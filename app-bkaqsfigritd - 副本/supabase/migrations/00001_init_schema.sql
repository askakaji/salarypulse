
-- 用户角色枚举
CREATE TYPE public.user_role AS ENUM ('user', 'admin');

-- 订阅类型枚举
CREATE TYPE public.subscription_type AS ENUM ('free_trial', 'monthly', 'lifetime');

-- 订单状态枚举
CREATE TYPE public.order_status AS ENUM ('pending', 'paid', 'cancelled', 'refunded');

-- 支付方式枚举
CREATE TYPE public.payment_method AS ENUM ('wechat', 'alipay');

-- 用户资料表
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  email text,
  phone text,
  role public.user_role NOT NULL DEFAULT 'user',
  subscription_type public.subscription_type NOT NULL DEFAULT 'free_trial',
  subscription_expires_at timestamptz,
  trial_started_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 订单表
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no text UNIQUE NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_type public.subscription_type NOT NULL,
  amount numeric(10,2) NOT NULL,
  payment_method public.payment_method NOT NULL,
  status public.order_status NOT NULL DEFAULT 'pending',
  wechat_pay_url text,
  alipay_pay_url text,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 自动同步新用户到 profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, phone, role, subscription_type, trial_started_at)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.phone,
    'user'::public.user_role,
    'free_trial'::public.subscription_type,
    now()
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 获取用户角色的安全函数（防止RLS递归）
CREATE OR REPLACE FUNCTION public.get_user_role(uid uuid)
RETURNS public.user_role
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = uid;
$$;

-- 启用 RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- profiles 策略
CREATE POLICY "管理员可访问所有profiles" ON public.profiles
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'admin'::public.user_role);

CREATE POLICY "用户可查看自己的profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "用户可更新自己的profile(不含角色)" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id)
  WITH CHECK (role IS NOT DISTINCT FROM public.get_user_role(auth.uid()));

-- orders 策略
CREATE POLICY "管理员可访问所有订单" ON public.orders
  FOR ALL TO authenticated USING (public.get_user_role(auth.uid()) = 'admin'::public.user_role);

CREATE POLICY "用户可查看自己的订单" ON public.orders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "用户可创建自己的订单" ON public.orders
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 订阅状态检查函数
CREATE OR REPLACE FUNCTION public.check_subscription_access(uid uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.profiles;
  trial_end timestamptz;
  result jsonb;
BEGIN
  SELECT * INTO p FROM public.profiles WHERE id = uid;
  
  IF p.id IS NULL THEN
    RETURN jsonb_build_object('has_access', false, 'reason', 'user_not_found');
  END IF;
  
  -- 永久用户
  IF p.subscription_type = 'lifetime' THEN
    RETURN jsonb_build_object('has_access', true, 'type', 'lifetime');
  END IF;
  
  -- 月度订阅
  IF p.subscription_type = 'monthly' THEN
    IF p.subscription_expires_at IS NOT NULL AND p.subscription_expires_at > now() THEN
      RETURN jsonb_build_object('has_access', true, 'type', 'monthly', 'expires_at', p.subscription_expires_at);
    ELSE
      RETURN jsonb_build_object('has_access', false, 'reason', 'subscription_expired', 'type', 'monthly');
    END IF;
  END IF;
  
  -- 免费试用
  trial_end := p.trial_started_at + INTERVAL '3 days';
  IF now() < trial_end THEN
    RETURN jsonb_build_object('has_access', true, 'type', 'free_trial', 'trial_ends_at', trial_end, 'trial_started_at', p.trial_started_at);
  ELSE
    RETURN jsonb_build_object('has_access', false, 'reason', 'trial_expired', 'trial_ends_at', trial_end);
  END IF;
END;
$$;
