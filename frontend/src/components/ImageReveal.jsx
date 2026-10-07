import React from "react"
import { motion } from "framer-motion"

export default function ImageReveal({ children, className = "", delay = 0 }) {
  return (
    <motion.div
      initial={{ clipPath: "inset(10% 10% 10% 10%)", scale: 1.08, opacity: 0 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1, opacity: 1 }}
      viewport={{ once: true }}
      transition={{
        duration: 1.0,
        delay: delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`overflow-hidden ${className}`}
    >
      {children}
    </motion.div>
  )
}
