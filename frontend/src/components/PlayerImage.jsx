import { useState } from 'react'
import './PlayerImage.css'

function PlayerImage({ player, className = '' }) {
  const [failed, setFailed] = useState(false)
  const imageUrl = player?.profile_image_url

  if (!imageUrl || failed) {
    return (
      <div
        className={`player-image-fallback ${className}`}
        aria-label="Player image unavailable"
      >
        {player?.full_name
          ?.split(' ')
          .filter(Boolean)
          .map((word) => word[0])
          .join('')
          .slice(0, 2)
          .toUpperCase() || ''}
      </div>
    )
  }

  return (
    <img
      src={imageUrl}
      alt={player?.full_name || 'Player'}
      className={className}
      onError={() => setFailed(true)}
    />
  )
}

export default PlayerImage