import React from "react";
import { motion } from "motion/react";
import { CheckCircle, XCircle } from "lucide-react";
import { Language } from "../lib/translations";

interface SuccessViewProps {
  lang: Language;
}

export default function SuccessView({ lang }: SuccessViewProps) {
  const [closeNotice, setCloseNotice] = React.useState(false);

  const handleClose = () => {
    window.close();
    setCloseNotice(true);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center bg-black">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-md w-full p-12 border border-white/10 rounded-2xl bg-neutral-900 shadow-2xl"
      >
        <div className="flex justify-center mb-8 text-emerald-500">
          <CheckCircle className="w-20 h-20" />
        </div>
        
        <h2 className="text-4xl font-serif font-black italic text-white mb-6 uppercase tracking-tighter">
          {lang === 'ko' ? "결제 완료" : "Payment Successful"}
        </h2>
        
        <p className="text-white/60 mb-12 leading-relaxed">
          {lang === 'ko' 
            ? "결제가 성공적으로 처리되었습니다. 이제 상세 분석 내용을 확인하실 수 있습니다." 
            : "Your payment has been processed successfully. You can now view your detailed report."}
          <br/>
          <span className="text-white/40 text-sm mt-4 block">
            {lang === 'ko'
              ? "(원래 리포트 창으로 돌아가시면 자동으로 업데이트됩니다)"
              : "(Return to the original report window, it will update automatically)"}
          </span>
        </p>

        {closeNotice && (
          <p className="mb-4 text-xs text-emerald-300/90 leading-relaxed">
            {lang === 'ko'
              ? "브라우저 보안 정책으로 탭이 자동으로 닫히지 않았습니다. 이 탭을 직접 닫고 원래 창으로 돌아가 주세요."
              : "Browser security prevented automatic tab closing. Please close this tab and return to the original window."}
          </p>
        )}

        <button
          onClick={handleClose}
          className="holo-button w-full py-6 bg-white text-black text-[12px] font-black uppercase tracking-[0.5em] transition-all rounded-none"
        >
          {lang === 'ko' ? "이 탭 닫기" : "Close This Tab"}
        </button>
      </motion.div>
    </div>
  );
}
