import crypto from 'crypto';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const data = Object.assign({}, req.query || {}, req.body || {});
  const BOT_TOKEN = process.env.BOT_TOKEN || '';
  const TG = 'https://' + 'api.telegram.org/bot' + BOT_TOKEN;

  const ITEMS = {
    prem_7:  { title: '👑 чипс премиум (7 дней)', desc: 'VIP-скин золотой феникс, авто-огонёк и бонусы', stars: 3, pref: 'VIP7' },
    prem_30: { title: '👑 чипс премиум (30 дней)', desc: 'VIP-скин золотой феникс, авто-огонёк и бонусы', stars: 6, pref: 'VIP30' },
    prem_90: { title: '👑 чипс премиум (90 дней)', desc: 'VIP-скин золотой феникс, авто-огонёк и бонусы', stars: 9, pref: 'VIP90' },
    pack_1:  { title: '💎 25 кристаллов', desc: 'набор редких кристаллов для магазина', stars: 1, pref: 'GEM25' },
    pack_3:  { title: '💎 85 кристаллов', desc: 'выгодный сундук кристаллов', stars: 3, pref: 'GEM85' },
    pack_6:  { title: '💎 200 кристаллов + 50 000 🪙', desc: 'королевская казна', stars: 6, pref: 'KING200' },
    pack_8:  { title: '🌌 скин «космический бог»', desc: 'эксклюзивный анимированный скин', stars: 8, pref: 'GODSKIN' }
  };

  // Генерация персонального кода с криптоподписью (привязан к user.id и номеру платежа)
  const makeCode = (pref, userId, chargeId) => {
    const nonce = String(chargeId || Date.now()).slice(-4).toUpperCase();
    const sig = crypto.createHmac('sha256', BOT_TOKEN).update(pref + ':' + userId + ':' + nonce).digest('hex').slice(0, 6).toUpperCase();
    return pref + '-' + userId + '-' + nonce + '-' + sig;
  };

  if (data.message && data.message.text && data.message.text.startsWith('/start buy_')) {
    const key = data.message.text.replace('/start buy_', '').trim();
    const item = ITEMS[key];
    if (item) {
      await fetch(TG + '/sendInvoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: data.message.chat.id,
          title: item.title,
          description: item.desc,
          payload: key,
          provider_token: '',
          currency: 'XTR',
          prices: [{ label: item.title, amount: item.stars }]
        })
      });
    }
    return res.status(200).send('ok');
  }

  if (data.pre_checkout_query) {
    await fetch(TG + '/answerPreCheckoutQuery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pre_checkout_query_id: data.pre_checkout_query.id, ok: true })
    });
    return res.status(200).send('ok');
  }

  if (data.message && data.message.successful_payment) {
    const pay = data.message.successful_payment;
    const item = ITEMS[pay.invoice_payload];
    const uid = data.message.from.id;
    const personalCode = item ? makeCode(item.pref, uid, pay.telegram_payment_charge_id) : 'OK';
    const txt = item
      ? '✅ оплата прошла успешно!\n\nтвой персональный одноразовый код :\n' + personalCode + '\n\nскопируй его и введи в настройках игры в поле «промокод».'
      : '✅ оплата прошла успешно!';
    await fetch(TG + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: data.message.chat.id, text: txt })
    });
    return res.status(200).send('ok');
  }

  return res.status(200).send('ok');
}
