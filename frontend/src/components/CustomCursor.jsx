import React, { useEffect, useState } from "react"
import { motion, useMotionValue, useSpring } from "framer-motion"

export default function CustomCursor() {
  const [cursorText, setCursorText] = useState("")
  const [isHovered, setIsHovered] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  const cursorX = useMotionValue(-100)
  const cursorY = useMotionValue(-100)

  const springConfig = { damping: 28, stiffness: 300, mass: 0.5 }
  const smoothX = useSpring(cursorX, springConfig)
  const smoothY = useSpring(cursorY, springConfig)

  useEffect(() => {
    // Only run custom cursor on desktop pointer devices
    const isTouchDevice = window.matchMedia("(pointer: coarse)").matches
    if (isTouchDevice) return

    const handleMouseMove = (e) => {
      cursorX.set(e.clientX)
      cursorY.set(e.clientY)
      if (!isVisible) setIsVisible(true)
    }

    const handleMouseLeave = () => setIsVisible(false)

    const handleMouseOver = (e) => {
      const target = e.target.closest("[data-cursor], button, a, input, select")
      if (target) {
        const text = target.getAttribute("data-cursor") || ""
        setCursorText(text)
        setIsHovered(true)
      } else {
        setIsHovered(false)
        setCursorText("")
      }
    }

    window.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseleave", handleMouseLeave)
    document.addEventListener("mouseover", handleMouseOver)

    return () => {
      window.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseleave", handleMouseLeave)
      document.removeEventListener("mouseover", handleMouseOver)
    }
  }, [cursorX, cursorY, isVisible])

  if (!isVisible) return null

  return (
    <motion.div
      className="pointer-events-none fixed top-0 left-0 z-[9999] hidden lg:block"
      style={{
        x: smoothX,
        y: smoothY,
        translateX: "-50%",
        translateY: "-50%",
      }}
    >
      <motion.div
        animate={{
          scale: isHovered ? (cursorText ? 1 : 1.4) : 1,
          backgroundColor: isHovered ? "rgba(168, 91, 24, 0.95)" : "rgba(61, 31, 11, 0.75)",
        }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className={`flex items-center justify-center rounded-full border border-[#D98324]/50 backdrop-blur-sm transition-all ${
          cursorText
            ? "px-3.5 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-widest text-[#FFFFFF] shadow-lg"
            : isHovered
            ? "h-9 w-9"
            : "h-4 w-4"
        }`}
      >
        {cursorText && <span className="uppercase text-[#FFFFFF] whitespace-nowrap">{cursorText}</span>}
      </motion.div>
    </motion.div>
  )
}
