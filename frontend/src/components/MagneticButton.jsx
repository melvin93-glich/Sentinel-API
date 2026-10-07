import React, { useRef, useState } from "react"
import { motion } from "framer-motion"

export default function MagneticButton({ children, className = "", onClick, ...props }) {
  const ref = useRef(null)
  const [position, setPosition] = useState({ x: 0, y: 0 })

  const handleMouseMove = (e) => {
    if (!ref.current) return
    const { clientX, clientY } = e
    const { left, top, width, height } = ref.current.getBoundingClientRect()
    const middleX = clientX - (left + width / 2)
    const middleY = clientY - (top + height / 2)

    // Limit maximum magnetic pull to 12px
    const distanceX = Math.max(-12, Math.min(12, middleX * 0.25))
    const distanceY = Math.max(-12, Math.min(12, middleY * 0.25))

    setPosition({ x: distanceX, y: distanceY })
  }

  const handleMouseLeave = () => {
    setPosition({ x: 0, y: 0 })
  }

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ x: position.x, y: position.y }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 350, damping: 20, mass: 0.5 }}
      onClick={onClick}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  )
}
