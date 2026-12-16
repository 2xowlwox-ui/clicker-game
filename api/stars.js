export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const data = Object.assign({}, req.query || {}, req.body || {});
  const TG_API = 'https://' + 'api.telegram.org/bot' + process.env.BOT_TOKEN;

  // 1. Подтверждение оплаты от серверов Telegram (обязательно для Stars)
  if (data.pre_checkout_query) {
    await fetch(TG_API + '/answerPreCheckoutQuery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pre_checkout_query_id: data.pre_checkout_query.id, ok: true })
    });
    return res.status(200).send('ok');
  }

  // 2. Создание ссылки на счёт (Invoice Link) в звёздах
  if (data.action === 'invoice') {
    const r = await fetch(TG_API + '/createInvoiceLink', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: data.title || 'покупка в чипс. путь к власти',
        description: data.desc || 'игровой набор',
        payload: data.payload || 'item',
        provider_token: '',
        currency: 'XTR',
        prices: [{ label: data.title || 'товар', amount: Number(data.stars) || 1 }]
      })
    });
    const json = await r.json();
    return res.status(200).json({ url: json.result });
  }

  return res.status(200).send('ok');
}
