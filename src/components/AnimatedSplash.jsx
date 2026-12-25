import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function AnimatedSplash({ onFinish, minDuration = 1400 }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(false), minDuration);
    const t2 = setTimeout(() => onFinish?.(), minDuration + 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [minDuration, onFinish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="anim-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* صورة الـsplash كاملة — بدون زوم */}
          <motion.img
            src="/splash.png"
            alt="splash"
            className="anim-splash-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Loading indicator */}
          <motion.div
            className="anim-splash-loader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.5 }}
          >
            <div className="anim-splash-dots">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  animate={{
                    scale: [0.6, 1, 0.6],
                    opacity: [0.4, 1, 0.4],
                  }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    delay: i * 0.15,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </div>
          </motion.div>

          <style>{`
            .anim-splash {
              position: fixed;
              inset: 0;
              z-index: 99999;
              background: #eef5ff;
              overflow: hidden;
              display: flex;
              align-items: center;
              justify-content: center;
            }

            .anim-splash-bg {
              position: absolute;
              inset: 0;
              width: 100%;
              height: 100%;
              object-fit: contain;
              background: #eef5ff;
              -webkit-user-drag: none;
              user-select: none;
              pointer-events: none;
            }

            .anim-splash-loader {
              position: absolute;
              bottom: 15%;
              left: 50%;
              transform: translateX(-50%);
              z-index: 2;
            }

            .anim-splash-dots {
              display: flex;
              gap: 10px;
            }
            .anim-splash-dots span {
              display: block;
              width: 10px;
              height: 10px;
              border-radius: 50%;
              background: #3b82f6;
              box-shadow: 0 2px 8px rgba(59, 130, 246, 0.35);
            }
          `}</style>
        </motion.div>
      )}
    </AnimatePresence>
  );
}