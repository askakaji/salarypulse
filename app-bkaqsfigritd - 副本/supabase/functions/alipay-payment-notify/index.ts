import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  try {
    const text = await req.text();
    const params: Record<string, string> = {};
    for (const pair of text.split('&')) {
      const [k, v] = pair.split('=');
      params[decodeURIComponent(k)] = decodeURIComponent(v || '');
    }

    const tradeStatus = params['trade_status'];
    const orderNo = params['out_trade_no'];

    if (tradeStatus !== 'TRADE_SUCCESS' && tradeStatus !== 'TRADE_FINISHED') {
      return new Response('success', { headers: { 'Content-Type': 'text/plain' } });
    }

    // 乐观锁更新
    const { data: order, error } = await supabase
      .from('orders')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('order_no', orderNo)
      .eq('status', 'pending')
      .select()
      .maybeSingle();

    if (error || !order) {
      return new Response('success', { headers: { 'Content-Type': 'text/plain' } });
    }

    // 更新用户订阅
    if (order.subscription_type === 'lifetime') {
      await supabase
        .from('profiles')
        .update({ subscription_type: 'lifetime', subscription_expires_at: null })
        .eq('id', order.user_id);
    } else if (order.subscription_type === 'monthly') {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      await supabase
        .from('profiles')
        .update({ subscription_type: 'monthly', subscription_expires_at: expiresAt.toISOString() })
        .eq('id', order.user_id);
    }

    return new Response('success', { headers: { 'Content-Type': 'text/plain' } });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('支付宝回调处理失败:', msg);
    return new Response('fail', { headers: { 'Content-Type': 'text/plain' } });
  }
});
