import { createClient } from 'npm:@supabase/supabase-js@2';
import { Wechatpay, Aes } from 'npm:wechatpay-axios-plugin';
import { corsHeaders } from '../_shared/cors.ts';

async function decryptTradeState(
  MCH_API_V3_KEY: string,
  associatedData: string,
  nonce: string,
  ciphertext: string,
): Promise<{ status: string; order_no: string }> {
  const plaintext = await Aes.AesGcm.decrypt(ciphertext, MCH_API_V3_KEY, nonce, associatedData);
  const obj = JSON.parse(plaintext);
  return {
    status: (obj.trade_state ?? '').toString() === 'SUCCESS' ? 'SUCCESS' : 'OTHERS',
    order_no: obj.out_trade_no ?? '',
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  try {
    const body = await req.json();
    const { resource } = body;

    const MCH_API_V3_KEY = Deno.env.get('MCH_API_V3_KEY') || '';
    const { status, order_no } = await decryptTradeState(
      MCH_API_V3_KEY,
      resource.associated_data,
      resource.nonce,
      resource.ciphertext,
    );

    if (status !== 'SUCCESS') {
      return new Response(JSON.stringify({ code: 'SUCCESS', message: '支付未成功' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 乐观锁：仅更新 pending 状态的订单
    const { data: order, error: updateError } = await supabase
      .from('orders')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('order_no', order_no)
      .eq('status', 'pending')
      .select()
      .maybeSingle();

    if (updateError || !order) {
      // 已处理或不存在，直接返回成功避免微信重试
      return new Response(JSON.stringify({ code: 'SUCCESS', message: 'OK' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 更新用户订阅状态
    if (order.subscription_type === 'lifetime') {
      await supabase
        .from('profiles')
        .update({ subscription_type: 'lifetime', subscription_expires_at: null })
        .eq('id', order.user_id);
    } else if (order.subscription_type === 'monthly') {
      // 月度：从当前时间延续30天
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      await supabase
        .from('profiles')
        .update({ subscription_type: 'monthly', subscription_expires_at: expiresAt.toISOString() })
        .eq('id', order.user_id);
    }

    return new Response(JSON.stringify({ code: 'SUCCESS', message: 'OK' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('微信回调处理失败:', msg);
    return new Response(JSON.stringify({ code: 'FAIL', message: msg }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
