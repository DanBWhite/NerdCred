// Small gold flame on RetroAchievements unlocks earned in hardcore mode (the only kind that counts toward cred)
export default function HardcoreMark() {
  return (
    <span className="hc-mark" title="Hardcore" aria-label="Hardcore" role="img">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path fill="currentColor" d="M8.6 1c.3 2.2-.9 3.4-2 4.6C5.5 6.8 4.5 8 4.5 9.9A3.6 3.6 0 0 0 8 13.6a3.6 3.6 0 0 0 3.5-3.7c0-1.3-.5-2.3-1.1-3.1-.1 1-.6 1.7-1.3 2 .4-2.8-.2-5.5-.5-7.8ZM8 15.2c-.9 0-1.6-.6-1.6-1.4 0-.9.9-1.5 1.6-2.6.7 1.1 1.6 1.7 1.6 2.6 0 .8-.7 1.4-1.6 1.4Z"/>
      </svg>
    </span>
  )
}
