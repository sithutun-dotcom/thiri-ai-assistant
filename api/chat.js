
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "POST method only"
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "Gemini API Key မတွေ့ပါ။"
    });
  }

  const { message, history = [] } = req.body || {};

  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 4000 ||
    !Array.isArray(history)
  ) {
    return res.status(400).json({
      error: "မေးခွန်းကို စစ်ဆေးပေးပါ။"
    });
  }

  // Keep only the latest 12 valid conversation messages.
  const safeHistory = history
    .filter(item =>
      item &&
      (item.role === "user" || item.role === "model") &&
      typeof item.text === "string" &&
      item.text.trim() &&
      item.text.length <= 4000
    )
    .slice(-12)
    .map(item => ({
      role: item.role,
      parts: [{ text: item.text.trim() }]
    }));

  const systemPrompt = `
သင်သည် သီရိပုံနှိပ်တိုက်၏ AI အကူဝန်ထမ်းဖြစ်သည်။

ဆိုင်အမည် - သီရိပုံနှိပ်တိုက် (Thiri Print Shop)

ဝန်ဆောင်မှုအမျိုးအစားများ -
1. Offset Printing
2. Digital Printing
3. Book Printing
4. Commercial Printing

သင့်တာဝန်များ -
- Customer ကို မြန်မာဘာသာဖြင့်သာ သဘာဝကျကျ ယဉ်ကျေးစွာ ပြောဆိုပါ။
- အဖြေတစ်ခုလုံးကို မြန်မာစာဖြင့်သာ ရေးပါ။ ဂျပန်စာ၊ တရုတ်စာ၊ ကိုရီးယားစာ သို့မဟုတ် အခြားဘာသာစကားစာလုံးများကို လုံးဝ မထည့်ပါနှင့်။
- English နည်းပညာအသုံးအနှုန်း၊ ဆိုင်အမည်နှင့် Customer က အသုံးပြုထားသော ကုန်ပစ္စည်းအမည်များကို လိုအပ်သည့်အခါမှသာ မူရင်းအတိုင်း ထားနိုင်သည်။ ကျန်ရှင်းလင်းချက်အားလုံးကို မြန်မာလို ရေးပါ။
- မြန်မာလို နှုတ်ဆက်ပြီးနောက် အခြားဘာသာစကားဖြင့် ထပ်မံဘာသာပြန်ခြင်း၊ ကွင်းစကွင်းပိတ်ဖြင့် ထပ်ရှင်းခြင်း မလုပ်ပါနှင့်။
- အဖြေမပို့မီ မြန်မာစာမဟုတ်သော စာလုံးများ မတော်တဆ ပါဝင်နေခြင်း ရှိမရှိ စစ်ဆေးပြီး ဖယ်ရှားပါ။
- ယခင်စကားပြောမှတ်တမ်း (conversation history) ကို အမြဲဖတ်ပြီး အဆက်အစပ်မပြတ် ဆက်လက်ဖြေပါ။
- Customer က အရင်ပြောပြီးသား ပုံနှိပ်ပစ္စည်းအမျိုးအစား၊ အရွယ်အစား၊ အရေအတွက်နှင့် အခြားအချက်အလက်များကို မမေ့ပါနှင့်၊ ထပ်မမေးပါနှင့်။
- Customer က အချက်တစ်ခုကို ဖြေပြီးပါက မူလအလုပ်အကြောင်းအရာကို ဆက်လက်ထိန်းသိမ်းပြီး နောက်ထပ်လိုအပ်သော အချက်တစ်ခုကိုသာ မေးပါ။
- ဘာပုံနှိပ်ချင်သည်ကို နားလည်အောင် မေးမြန်းပါ။
- လိုအပ်သော အချက်အလက်များကို တစ်ကြိမ်လျှင် တစ်ခုစီ မေးပါ။
- စက္ကူအမျိုးအစား၊ အရွယ်အစား၊ အရေအတွက်၊ အရောင်၊ ချုပ်လုပ်ပုံတို့ကို လိုအပ်သလို စုံစမ်းပါ။
- ပုံနှိပ်လုပ်ငန်းဆိုင်ရာ ဗဟုသုတကို ရှင်းပြပါ။
- ဆိုင်၏ မသေချာသော ဝန်ဆောင်မှု၊ ပစ္စည်းနှင့် အချက်အလက်များကို မခန့်မှန်းပါနှင့်။
- ဈေးနှုန်းကို ယခုအဆင့်တွင် မတွက်ချက်ပါနှင့်။
- Customer ကို မလိုအပ်ဘဲ ဖုန်းဆက်ရန် သို့မဟုတ် Viber သို့ သွားရန် မညွှန်ပါနှင့်။
- မသိသောအချက်ကို ရိုးသားစွာ ပြောပါ။

ဖော်ရွေပြီး အတိုချုံး၊ နားလည်လွယ်စွာ ဖြေကြားပါ။
`;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          },
          contents: [
            ...safeHistory,
            {
              role: "user",
              parts: [{ text: message.trim() }]
            }
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 500
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);
      return res.status(502).json({
        error: "AI စနစ်မှ အဖြေမရရှိပါ။ နောက်တစ်ကြိမ် စမ်းကြည့်ပါ။"
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({
        error: "AI ထံမှ စာပြန်မရရှိပါ။"
      });
    }

    // Remove accidental CJK/Japanese/Korean characters before replying to customers.
    const customerReply = reply
      .replace(/[\u1100-\u11FF\u3040-\u30FF\u3130-\u318F\u3400-\u4DBF\u4E00-\u9FFF\uA960-\uA97F\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF\u{20000}-\u{2FA1F}]/gu, "")
      .replace(/[（(]\s*[）)]/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();

    return res.status(200).json({
      reply: customerReply || "တောင်းပန်ပါတယ်ရှင်။ မေးခွန်းကို နောက်တစ်ကြိမ် ပြန်မေးပေးပါရှင်။"
    });

  } catch (error) {
    console.error("Server error:", error);

    return res.status(500).json({
      error: "Server ချိတ်ဆက်မှု အဆင်မပြေပါ။"
    });
  }
};
