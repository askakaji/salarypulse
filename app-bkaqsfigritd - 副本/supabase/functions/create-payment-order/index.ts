import { createClient } from 'npm:@supabase/supabase-js@2';
import { Wechatpay } from 'npm:wechatpay-axios-plugin';
import ShortUniqueId from 'npm:short-unique-id';
import { corsHeaders } from '../_shared/cors.ts';

function generateOrderNo() {
  const uid = new ShortUniqueId({ length: 8 });
  const yymmdd = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `ORD-${yymmdd}-${uid.rnd()}`;
}

async function createWechatPayUrl(
  MERCHANT_ID: string,
  MERCHANT_APP_ID: string,
  MCH_CERT_SERIAL_NO: string,
  MCH_PRIVATE_KEY: string,
  WECHAT_PAY_PUBLIC_KEY_ID: string,
  WECHAT_PAY_PUBLIC_KEY: string,
  outTradeNo: string,
  amount: number,
  notifyUrl: string,
  description: string,
) {
  try {
    const wxpay = new Wechatpay({
      mchid: MERCHANT_ID,
      serial: MCH_CERT_SERIAL_NO,
      privateKey: MCH_PRIVATE_KEY,
      certs: { [WECHAT_PAY_PUBLIC_KEY_ID]: WECHAT_PAY_PUBLIC_KEY },
    });
    const res = await wxpay.v3.pay.transactions.native.post(
      {
        mchid: MERCHANT_ID,
        out_trade_no: outTradeNo,
        appid: MERCHANT_APP_ID,
        description,
        notify_url: notifyUrl,
        amount: { total: Math.round(amount * 100) },
      },
      { headers: { 'Wechatpay-Serial': WECHAT_PAY_PUBLIC_KEY_ID } },
    );
    if (res.data.code_url) {
      return { success: true, url: res.data.code_url };
    }
    return { success: false, error: res.data.message || JSON.stringify(res.data) };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // 获取当前用户
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: '未授权' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: '用户认证失败' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { subscription_type, payment_method } = await req.json();

    // 定价
    const prices: Record<string, number> = { monthly: 9.9, lifetime: 59 };
    const descriptions: Record<string, string> = {
      monthly: '实时工资计算器 - 月度订阅',
      lifetime: '实时工资计算器 - 永久买断',
    };

    if (!prices[subscription_type]) {
      return new Response(JSON.stringify({ error: '无效的订阅类型' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const amount = prices[subscription_type];
    const orderNo = generateOrderNo();
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;

    let wechatPayUrl: string | null = null;
    let alipayPayUrl: string | null = null;

    if (payment_method === 'wechat') {
      const MERCHANT_ID = Deno.env.get('MERCHANT_ID') || '';
      const MERCHANT_APP_ID = Deno.env.get('MERCHANT_APP_ID') || '';
      const MCH_CERT_SERIAL_NO = Deno.env.get('MCH_CERT_SERIAL_NO') || '';
      const MCH_PRIVATE_KEY = (Deno.env.get('MCH_PRIVATE_KEY') || '').replace(/\\n/g, '\n');
      const WECHAT_PAY_PUBLIC_KEY_ID = Deno.env.get('WECHAT_PAY_PUBLIC_KEY_ID') || '';
      const WECHAT_PAY_PUBLIC_KEY = (Deno.env.get('WECHAT_PAY_PUBLIC_KEY') || '').replace(/\\n/g, '\n');

      if (!MERCHANT_ID || !MERCHANT_APP_ID) {
        return new Response(JSON.stringify({ error: '微信支付密钥未配置，请在插件中心配置微信支付密钥' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const notifyUrl = `${supabaseUrl}/functions/v1/wechat-payment-webhook`;
      const result = await createWechatPayUrl(
        MERCHANT_ID, MERCHANT_APP_ID, MCH_CERT_SERIAL_NO, MCH_PRIVATE_KEY,
        WECHAT_PAY_PUBLIC_KEY_ID, WECHAT_PAY_PUBLIC_KEY,
        orderNo, amount, notifyUrl, descriptions[subscription_type],
      );
      if (!result.success) {
        return new Response(JSON.stringify({ error: `微信支付创建失败: ${result.error}` }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      wechatPayUrl = result.url!;
    } else if (payment_method === 'alipay') {
      // 支付宝当面付（扫码支付）
      const ALIPAY_APP_ID = Deno.env.get('ALIPAY_APP_ID') || '';
      const ALIPAY_PRIVATE_KEY = (Deno.env.get('ALIPAY_PRIVATE_KEY') || '').replace(/\\n/g, '\n');
      const ALIPAY_PUBLIC_KEY = (Deno.env.get('ALIPAY_PUBLIC_KEY') || '').replace(/\\n/g, '\n');

      if (!ALIPAY_APP_ID || !ALIPAY_PRIVATE_KEY) {
        return new Response(JSON.stringify({ error: '支付宝密钥未配置，请在插件中心配置支付宝密钥' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // 支付宝预创建订单（当面付）
      const notifyUrl = `${supabaseUrl}/functions/v1/alipay-payment-notify`;
      const params: Record<string, string> = {
        app_id: ALIPAY_APP_ID,
        method: 'alipay.trade.precreate',
        charset: 'utf-8',
        sign_type: 'RSA2',
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        version: '1.0',
        notify_url: notifyUrl,
        biz_content: JSON.stringify({
          out_trade_no: orderNo,
          total_amount: amount.toFixed(2),
          subject: descriptions[subscription_type],
        }),
      };

      // RSA2 签名
      const sortedKeys = Object.keys(params).sort();
      const signStr = sortedKeys.map(k => `${k}=${params[k]}`).join('&');

      // 使用 Web Crypto API 签名
      const privateKeyPem = ALIPAY_PRIVATE_KEY
        .replace(/-----BEGIN (RSA )?PRIVATE KEY-----/g, '')
        .replace(/-----END (RSA )?PRIVATE KEY-----/g, '')
        .replace(/\s+/g, '');
      const binaryKey = Uint8Array.from(atob(privateKeyPem), c => c.charCodeAt(0));

      let sign = '';
      try {
        const cryptoKey = await crypto.subtle.importKey(
          'pkcs8',
          binaryKey.buffer,
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
          false,
          ['sign'],
        );
        const encoder = new TextEncoder();
        const signature = await crypto.subtle.sign(
          'RSASSA-PKCS1-v1_5',
          cryptoKey,
          encoder.encode(signStr),
        );
        sign = btoa(String.fromCharCode(...new Uint8Array(signature)));
      } catch (signErr: unknown) {
        const msg = signErr instanceof Error ? signErr.message : String(signErr);
        console.error('支付宝签名失败:', msg);
        return new Response(JSON.stringify({ error: '支付宝签名失败，请检查私钥配置' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      params.sign = sign;

      const body = Object.keys(params)
        .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
        .join('&');

      const alipayRes = await fetch('https://openapi.alipay.com/gateway.do', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      const alipayData = await alipayRes.json();
      const preCreateResponse = alipayData['alipay_trade_precreate_response'];

      if (!preCreateResponse || preCreateResponse.code !== '10000') {
        const errMsg = preCreateResponse?.sub_msg || preCreateResponse?.msg || '支付宝预创建失败';
        return new Response(JSON.stringify({ error: errMsg }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      alipayPayUrl = preCreateResponse.qr_code;
    }

    // 创建订单
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_no: orderNo,
        user_id: user.id,
        subscription_type,
        amount,
        payment_method,
        status: 'pending',
        wechat_pay_url: wechatPayUrl,
        alipay_pay_url: alipayPayUrl,
      })
      .select()
      .single();

    if (orderError) {
      return new Response(JSON.stringify({ error: `订单创建失败: ${orderError.message}` }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ order_no: order.order_no, order_id: order.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
