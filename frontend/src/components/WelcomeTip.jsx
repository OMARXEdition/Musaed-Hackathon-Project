import React, { useEffect, useState } from 'react';

const tips = [
  'رحلة التعلّم تبدأ من السؤال.',
  'ابدأ بسؤال بسيط عن شيء يثير فضولك.',
  'اطلب شرحًا بكلمات أبسط.',
  'جرّب أن تطلب مثالًا من حياتك اليومية.',
  'قسّم السؤال الكبير إلى أسئلة صغيرة.',
  'اذكر ما تعرفه لأبدأ معك من هناك.',
  'جرّب صياغة سؤالك بطريقة أخرى.',
  'أخبرني بما لم يتضح لنشرحه من جديد.',
  'جرّب أن تلخّص ما فهمته بكلماتك.',
  'تحقّق من المعلومات المهمة من مصدرها الأصلي.',
];

const tipInterval = 8_000;

export default function WelcomeTip({ isTyping }) {
  const [{ current, previous }, setTip] = useState({ current: 0, previous: null });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTip(({ current: index }) => ({ current: (index + 1) % tips.length, previous: index }));
    }, tipInterval);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <p className="chat-tip" aria-hidden={isTyping}>
      {previous !== null && (
        <span className="chat-tip-text chat-tip-text--previous" aria-hidden="true" key={previous}>
          {tips[previous]}
        </span>
      )}
      <span className={previous === null ? 'chat-tip-text' : 'chat-tip-text chat-tip-text--next'} key={current}>
        {tips[current]}
      </span>
    </p>
  );
}
