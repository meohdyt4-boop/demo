import { useEffect, useRef, useState } from 'react'

export default function useTimer(deadline, onExpire) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
  const expireRef = useRef(onExpire)
  const expiredRef = useRef(false)

  useEffect(() => { expireRef.current = onExpire }, [onExpire])

  useEffect(() => {
    const update = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSeconds(remaining)
      if (remaining === 0 && !expiredRef.current) {
        expiredRef.current = true
        expireRef.current?.()
      }
    }

    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [deadline])

  return seconds
}
