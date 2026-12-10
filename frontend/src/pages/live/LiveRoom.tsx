import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Bell,
  Check,
  Copy,
  Hand,
  ListChecks,
  MessageCircle,
  Mic,
  MicOff,
  MonitorUp,
  MonitorOff,
  Plus,
  PhoneOff,
  Radio,
  RotateCcw,
  Send,
  Smile,
  Square,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react'
import {
  Room,
  RoomEvent,
  Track,
  type LocalParticipant,
  type Participant,
  type RemoteParticipant,
} from 'livekit-client'
import { Alert, Button, Spinner } from '../../components/ui'
import type { LiveKitToken, LiveParticipant } from '../../entities/live'
import { useToast } from '../../hooks/useToast'
import { toErrorMessage } from '../../services/apiClient'
import {
  admitParticipant,
  endLive,
  exchangeTicket,
  listWaitingParticipants,
  rejectParticipant,
} from '../../services/live.service'
import {
  clearLiveSession,
  publicLiveUrl,
  readTicket,
  readToken,
  saveToken,
} from '../../services/liveSession'
import './LiveRoom.css'

function displayName(participant: Participant): string {
  if (participant.name) return participant.name
  if (participant.identity.startsWith('teacher-')) return 'Enseignant'
  return 'Participant'
}

function initial(participant: Participant): string {
  return displayName(participant).slice(0, 1).toUpperCase()
}

const LIVE_TOPIC = 'learnclassroom-live'

const QUICK_REACTIONS = [
  { emoji: '👏', label: 'Applaudir' },
  { emoji: '❤️', label: 'Aimer' },
  { emoji: '👍', label: 'OK' },
]

const PICKER_REACTIONS = [
  '👏',
  '❤️',
  '👍',
  '👌',
  '😂',
  '😮',
  '😢',
  '🎉',
  '🔥',
  '💯',
  '🙌',
  '😍',
  '🤔',
  '👀',
  '✅',
  '🙏',
]

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  const paddedMinutes = String(minutes).padStart(2, '0')
  const paddedSeconds = String(rest).padStart(2, '0')
  return hours > 0
    ? `${hours}:${paddedMinutes}:${paddedSeconds}`
    : `${paddedMinutes}:${paddedSeconds}`
}

type LiveInteraction =
  | { id: string; type: 'chat'; text: string }
  | { id: string; type: 'reaction'; emoji: string }
  | { type: 'hand'; raised: boolean }
  | { type: 'poll'; poll: LivePoll }
  | { type: 'poll-vote'; pollId: string; optionIndex: number }
  | { type: 'poll-close'; pollId: string }
  | { type: 'poll-sync-request' }

interface LivePoll {
  id: string
  question: string
  options: string[]
  votes: Record<string, number>
  closed: boolean
}

interface ChatEntry {
  id: string
  identity: string
  name: string
  text: string
  at: number
}

interface FloatingReaction {
  id: string
  emoji: string
  left: number
  bottom: number
}

interface ReactionOrigin {
  x: number
  y: number
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function ParticipantTile({
  participant,
  isLocal,
  handRaised = false,
}: {
  participant: LocalParticipant | RemoteParticipant
  isLocal: boolean
  handRaised?: boolean
}) {
  const screenPublication = participant.getTrackPublication(
    Track.Source.ScreenShare,
  )
  const cameraPublication = participant.getTrackPublication(
    Track.Source.Camera,
  )
  const audioPublication = participant.getTrackPublication(
    Track.Source.Microphone,
  )

  const videoTrack =
    screenPublication?.videoTrack ?? cameraPublication?.videoTrack
  const isScreen = Boolean(screenPublication?.videoTrack)

  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    const element = videoRef.current
    if (!element || !videoTrack) return

    videoTrack.attach(element)

    return () => {
      videoTrack.detach(element)
    }
  }, [videoTrack])

  useEffect(() => {
    const element = audioRef.current
    const audioTrack = audioPublication?.audioTrack

    if (isLocal || !element || !audioTrack) return

    audioTrack.attach(element)

    return () => {
      audioTrack.detach(element)
    }
  }, [audioPublication, isLocal])

  return (
    <div
      className={`live-tile ${isLocal ? 'live-tile--local' : ''} ${
        isScreen ? 'live-tile--screen' : ''
      }`}
    >
      {videoTrack ? (
        <video
          ref={videoRef}
          className="live-tile__video"
          autoPlay
          playsInline
          muted={isLocal}
        />
      ) : (
        <div className="live-tile__placeholder">
          <span className="live-tile__avatar">{initial(participant)}</span>
          <span className="live-tile__placeholder-text">
            Caméra désactivée
          </span>
        </div>
      )}

      {!isLocal && <audio ref={audioRef} autoPlay />}

      <div className="live-tile__label">
        <span className="live-tile__name">
          {displayName(participant)}
          {isLocal ? ' (vous)' : ''}
        </span>
        {isScreen && (
          <span className="live-tile__badge">
            <MonitorUp size={12} /> Partage
          </span>
        )}
        {handRaised && (
          <span className="live-tile__hand" aria-label="Main levée">
            <Hand size={13} />
          </span>
        )}
        {!participant.isMicrophoneEnabled && (
          <span className="live-tile__muted" aria-label="Micro coupé">
            <MicOff size={13} />
          </span>
        )}
      </div>
    </div>
  )
}

export function LiveRoom() {
  const { slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  const manageLiveId =
    searchParams.get('manage') === '1'
      ? searchParams.get('liveId')
      : null

  const [room, setRoom] = useState<Room | null>(null)
  const [version, setVersion] = useState(0)
  const [connecting, setConnecting] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [micEnabled, setMicEnabled] = useState(false)
  const [cameraEnabled, setCameraEnabled] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [busy, setBusy] = useState(false)
  const roomRef = useRef<Room | null>(null)
  const leavingRef = useRef(false)

  const [waitingOpen, setWaitingOpen] = useState(false)
  const [waiting, setWaiting] = useState<LiveParticipant[]>([])
  const [waitingLoading, setWaitingLoading] = useState(false)
  const [waitingError, setWaitingError] = useState('')
  const [waitingBusy, setWaitingBusy] = useState<string | null>(null)
  const [waitingRefresh, setWaitingRefresh] = useState(0)
  const [ending, setEnding] = useState(false)

  const [chatOpen, setChatOpen] = useState(false)
  const [panelTab, setPanelTab] = useState<'chat' | 'qcm'>('chat')
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [chatMessages, setChatMessages] = useState<ChatEntry[]>([])
  const [chatDraft, setChatDraft] = useState('')
  const [activePoll, setActivePoll] = useState<LivePoll | null>(null)
  const [pollDraftOpen, setPollDraftOpen] = useState(false)
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptions, setPollOptions] = useState(['', '', '', ''])
  const [unreadCount, setUnreadCount] = useState(0)
  const [handRaised, setHandRaised] = useState(false)
  const [raisedHands, setRaisedHands] = useState<Record<string, boolean>>({})
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>(
    [],
  )
  const chatOpenRef = useRef(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const reactionPickerRef = useRef<HTMLDivElement>(null)
  const activePollRef = useRef<LivePoll | null>(null)

  useEffect(() => {
    activePollRef.current = activePoll
  }, [activePoll])

  useEffect(() => {
    const chatVisible = chatOpen && panelTab === 'chat'
    chatOpenRef.current = chatVisible
    if (chatVisible) {
      setUnreadCount(0)
    }
  }, [chatOpen, panelTab])

  useEffect(() => {
    if (chatOpen && panelTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chatMessages, chatOpen, panelTab])

  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsed((value) => value + 1)
    }, 1000)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!emojiPickerOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (
        reactionPickerRef.current &&
        !reactionPickerRef.current.contains(event.target as Node)
      ) {
        setEmojiPickerOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setEmojiPickerOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [emojiPickerOpen])

  const pushReaction = useCallback(
    (emoji: string, origin?: ReactionOrigin) => {
      const id = makeId()
      const reaction: FloatingReaction = {
        id,
        emoji,
        left: origin
          ? origin.x
          : window.innerWidth * (0.12 + Math.random() * 0.76),
        bottom: origin ? Math.max(80, window.innerHeight - origin.y) : 140,
      }

      setFloatingReactions((current) => [...current, reaction].slice(-16))

      window.setTimeout(() => {
        setFloatingReactions((current) =>
          current.filter((item) => item.id !== id),
        )
      }, 2600)
    },
    [],
  )

  const publishInteraction = useCallback(
    async (message: LiveInteraction) => {
      const current = roomRef.current
      if (!current) return

      try {
        await current.localParticipant.publishData(
          new TextEncoder().encode(JSON.stringify(message)),
          { reliable: message.type !== 'reaction', topic: LIVE_TOPIC },
        )
      } catch (cause) {
        toast.error(toErrorMessage(cause))
      }
    },
    [toast],
  )

  useEffect(() => {
    let cancelled = false
    let activeRoom: Room | null = null

    async function connect() {
      let token: LiveKitToken | null = readToken(slug)

      if (!token) {
        const ticket = readTicket(slug)

        if (!ticket) {
          navigate(`/live/${slug}`, { replace: true })
          return
        }

        try {
          token = await exchangeTicket(ticket)
          saveToken(slug, token)
        } catch (cause) {
          if (!cancelled) {
            setError(toErrorMessage(cause))
            setConnecting(false)
          }
          return
        }
      }

      const nextRoom = new Room({
        adaptiveStream: true,
        dynacast: true,
      })

      activeRoom = nextRoom
      roomRef.current = nextRoom

      const bump = () => setVersion((value) => value + 1)

      nextRoom
        .on(RoomEvent.TrackSubscribed, bump)
        .on(RoomEvent.TrackUnsubscribed, bump)
        .on(RoomEvent.ParticipantConnected, bump)
        .on(RoomEvent.ParticipantDisconnected, (participant) => {
          bump()
          setRaisedHands((current) => {
            if (!current[participant.identity]) return current
            const next = { ...current }
            delete next[participant.identity]
            return next
          })
        })
        .on(RoomEvent.TrackMuted, bump)
        .on(RoomEvent.TrackUnmuted, bump)
        .on(RoomEvent.LocalTrackPublished, bump)
        .on(RoomEvent.LocalTrackUnpublished, bump)
        .on(RoomEvent.ActiveSpeakersChanged, bump)
        .on(
          RoomEvent.DataReceived,
          (payload, participant, _kind, topic) => {
            if (topic !== LIVE_TOPIC || !participant) return

            let message: LiveInteraction

            try {
              message = JSON.parse(
                new TextDecoder().decode(payload),
              ) as LiveInteraction
            } catch {
              return
            }

            if (!message || typeof message !== 'object') return

            if (message.type === 'chat') {
              const text =
                typeof message.text === 'string' ? message.text.trim() : ''
              if (!text) return

              const entry: ChatEntry = {
                id: typeof message.id === 'string' ? message.id : makeId(),
                identity: participant.identity,
                name: displayName(participant),
                text,
                at: Date.now(),
              }

              setChatMessages((current) => {
                if (current.some((item) => item.id === entry.id)) return current
                return [...current, entry].slice(-200)
              })

              if (!chatOpenRef.current) {
                setUnreadCount((count) => count + 1)
              }
              return
            }

            if (message.type === 'reaction') {
              if (typeof message.emoji !== 'string') return
              pushReaction(message.emoji.slice(0, 4))
              return
            }

            if (message.type === 'hand') {
              setRaisedHands((current) => ({
                ...current,
                [participant.identity]: Boolean(message.raised),
              }))
              return
            }

            if (message.type === 'poll-sync-request') {
              const poll = activePollRef.current
              if (manageLiveId && poll) {
                void publishInteraction({ type: 'poll', poll })
              }
              return
            }

            if (message.type === 'poll') {
              if (
                !participant.identity.startsWith('teacher-') ||
                typeof message.poll?.id !== 'string' ||
                typeof message.poll.question !== 'string' ||
                !Array.isArray(message.poll.options) ||
                message.poll.options.length < 2 ||
                message.poll.options.length > 4 ||
                !message.poll.options.every(
                  (option) =>
                    typeof option === 'string' &&
                    option.trim().length > 0 &&
                    option.length <= 120,
                )
              ) {
                return
              }

              setActivePoll({
                id: message.poll.id,
                question: message.poll.question.slice(0, 240),
                options: message.poll.options,
                votes:
                  typeof message.poll.votes === 'object' &&
                  message.poll.votes !== null
                    ? message.poll.votes
                    : {},
                closed: Boolean(message.poll.closed),
              })
              setChatOpen(true)
              return
            }

            if (message.type === 'poll-vote') {
              if (
                typeof message.pollId !== 'string' ||
                !Number.isInteger(message.optionIndex)
              ) {
                return
              }

              setActivePoll((current) => {
                if (
                  !current ||
                  current.id !== message.pollId ||
                  current.closed ||
                  message.optionIndex < 0 ||
                  message.optionIndex >= current.options.length
                ) {
                  return current
                }

                return {
                  ...current,
                  votes: {
                    ...current.votes,
                    [participant.identity]: message.optionIndex,
                  },
                }
              })
              return
            }

            if (message.type === 'poll-close') {
              if (
                !participant.identity.startsWith('teacher-') ||
                typeof message.pollId !== 'string'
              ) {
                return
              }

              setActivePoll((current) =>
                current?.id === message.pollId
                  ? { ...current, closed: true }
                  : current,
              )
            }
          },
        )
        .on(RoomEvent.Disconnected, () => {
          bump()
          if (!cancelled && !leavingRef.current) {
            setError('La connexion au live a été interrompue.')
          }
        })

      try {
        await nextRoom.connect(token.serverUrl, token.token)
      } catch (cause) {
        if (!cancelled) {
          setError(toErrorMessage(cause))
          setConnecting(false)
        }
        return
      }

      if (cancelled) {
        await nextRoom.disconnect()
        return
      }

      setRoom(nextRoom)
      setConnecting(false)
      if (!manageLiveId) {
        void publishInteraction({ type: 'poll-sync-request' })
      }

      let cameraOk = true
      let micOk = true

      try {
        await nextRoom.localParticipant.setCameraEnabled(true)
      } catch {
        cameraOk = false
      }

      try {
        await nextRoom.localParticipant.setMicrophoneEnabled(true)
      } catch {
        micOk = false
      }

      if (cancelled) return

      setCameraEnabled(cameraOk)
      setMicEnabled(micOk)
      bump()

      if (!cameraOk || !micOk) {
        setNotice(
          'Certains périphériques n’ont pas pu être activés. Vérifiez les autorisations de votre navigateur.',
        )
      }
    }

    void connect()

    return () => {
      cancelled = true
      roomRef.current = null
      if (activeRoom) {
        void activeRoom.disconnect()
      }
    }
  }, [manageLiveId, navigate, publishInteraction, pushReaction, slug])

  useEffect(() => {
    if (!manageLiveId) return

    let active = true
    const controller = new AbortController()

    async function fetchWaiting(showLoader: boolean) {
      if (showLoader) setWaitingLoading(true)

      try {
        const data = await listWaitingParticipants(
          manageLiveId!,
          controller.signal,
        )

        if (!active) return
        setWaiting(data ?? [])
        setWaitingError('')
      } catch (cause) {
        if (active && !controller.signal.aborted) {
          setWaitingError(toErrorMessage(cause))
        }
      } finally {
        if (active && showLoader) setWaitingLoading(false)
      }
    }

    void fetchWaiting(true)

    const interval = window.setInterval(() => {
      void fetchWaiting(false)
    }, 4000)

    return () => {
      active = false
      controller.abort()
      window.clearInterval(interval)
    }
  }, [manageLiveId, waitingRefresh])

  async function handleAdmit(participant: LiveParticipant) {
    if (!manageLiveId) return

    setWaitingBusy(participant.id)

    try {
      await admitParticipant(manageLiveId, participant.id)
      toast.success('Participant accepté.')
      setWaitingRefresh((value) => value + 1)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setWaitingBusy(null)
    }
  }

  async function handleReject(participant: LiveParticipant) {
    if (!manageLiveId) return

    setWaitingBusy(participant.id)

    try {
      await rejectParticipant(manageLiveId, participant.id)
      toast.info('Demande refusée.')
      setWaitingRefresh((value) => value + 1)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setWaitingBusy(null)
    }
  }

  async function toggleMicrophone() {
    const current = roomRef.current
    if (!current) return

    setBusy(true)

    try {
      await current.localParticipant.setMicrophoneEnabled(!micEnabled)
      setMicEnabled((value) => !value)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function toggleCamera() {
    const current = roomRef.current
    if (!current) return

    setBusy(true)

    try {
      await current.localParticipant.setCameraEnabled(!cameraEnabled)
      setCameraEnabled((value) => !value)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function toggleScreenShare() {
    const current = roomRef.current
    if (!current) return

    setBusy(true)

    try {
      await current.localParticipant.setScreenShareEnabled(!sharing)
      setSharing((value) => !value)
    } catch (cause) {
      toast.error(toErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function endLiveSession() {
    if (!manageLiveId) return

    const confirmed = window.confirm(
      'Terminer ce live ? Les participants seront déconnectés.',
    )

    if (!confirmed) return

    setEnding(true)

    try {
      await endLive(manageLiveId)
      leavingRef.current = true
      clearLiveSession(slug)

      const current = roomRef.current
      roomRef.current = null

      if (current) {
        await current.disconnect()
      }

      toast.success('Le live est terminé.')
      navigate('/teacher/lives')
    } catch (cause) {
      toast.error(toErrorMessage(cause))
      setEnding(false)
    }
  }

  async function leave() {
    const current = roomRef.current
    leavingRef.current = true
    roomRef.current = null
    clearLiveSession(slug)

    if (current) {
      await current.disconnect()
    }

    navigate(`/live/${slug}`)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicLiveUrl(slug))
      toast.success('Lien du live copié.')
    } catch {
      toast.error('Impossible de copier le lien.')
    }
  }

  async function sendChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const current = roomRef.current
    const text = chatDraft.trim()
    if (!current || !text) return

    const participant = current.localParticipant
    const entry: ChatEntry = {
      id: makeId(),
      identity: participant.identity,
      name: displayName(participant),
      text,
      at: Date.now(),
    }

    setChatDraft('')
    setChatMessages((messages) => [...messages, entry].slice(-200))
    await publishInteraction({ id: entry.id, type: 'chat', text })
  }

  function createPoll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const question = pollQuestion.trim()
    const options = pollOptions.map((option) => option.trim()).filter(Boolean)

    if (question.length < 3) {
      toast.error('La question doit contenir au moins 3 caractères.')
      return
    }

    if (options.length < 2) {
      toast.error('Ajoutez au moins deux choix au QCM.')
      return
    }

    const poll: LivePoll = {
      id: makeId(),
      question,
      options,
      votes: {},
      closed: false,
    }

    setActivePoll(poll)
    setChatOpen(true)
    setPanelTab('qcm')
    setPollDraftOpen(false)
    setPollQuestion('')
    setPollOptions(['', '', '', ''])
    void publishInteraction({ type: 'poll', poll })
  }

  function voteOnPoll(optionIndex: number) {
    if (!activePoll || activePoll.closed) return
    if (activePoll.votes[local.identity] !== undefined) return

    setActivePoll((current) => {
      if (!current || current.id !== activePoll.id || current.closed) {
        return current
      }

      return {
        ...current,
        votes: { ...current.votes, [local.identity]: optionIndex },
      }
    })
    void publishInteraction({
      type: 'poll-vote',
      pollId: activePoll.id,
      optionIndex,
    })
  }

  function closePoll() {
    if (!manageLiveId || !activePoll) return
    setActivePoll((current) =>
      current ? { ...current, closed: true } : current,
    )
    void publishInteraction({ type: 'poll-close', pollId: activePoll.id })
  }

  function sendReaction(emoji: string, origin?: ReactionOrigin) {
    pushReaction(emoji, origin)
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(15)
    }
    void publishInteraction({ id: makeId(), type: 'reaction', emoji })
  }

  function reactAtPointer(event: MouseEvent<HTMLElement>) {
    const origin = { x: event.clientX, y: event.clientY }
    sendReaction('❤️', origin)
    const burst = [0, 1]
    burst.forEach((index) => {
      window.setTimeout(() => {
        pushReaction('❤️', {
          x: origin.x + (Math.random() * 56 - 28),
          y: origin.y + (Math.random() * 24 - 12),
        })
      }, 70 * (index + 1))
    })
  }

  function toggleHand() {
    const raised = !handRaised
    const identity = roomRef.current?.localParticipant.identity

    setHandRaised(raised)

    if (identity) {
      setRaisedHands((current) => ({ ...current, [identity]: raised }))
    }

    void publishInteraction({ type: 'hand', raised })
  }

  if (error) {
    return (
      <div className="live-room live-room--state">
        <div className="live-room__state-card">
          <Radio size={38} />
          <h1>Connexion au live impossible</h1>
          <p>{error}</p>
          <div className="live-room__state-actions">
            <Button
              icon={<RotateCcw size={16} />}
              onClick={() => window.location.reload()}
            >
              Réessayer
            </Button>
            <Button variant="ghost" onClick={() => void leave()}>
              Retour au live
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (connecting || !room) {
    return (
      <div className="live-room live-room--state">
        <div className="live-room__state-card">
          <Spinner size={40} />
          <h1>Connexion à la salle…</h1>
          <p>Préparation de votre caméra et de votre microphone.</p>
        </div>
      </div>
    )
  }

  const local = room.localParticipant
  const remotes = Array.from(room.remoteParticipants.values())
  const participantCount = remotes.length + 1

  return (
    <div className="live-room" data-version={version}>
      <header className="live-room__header">
        <div className="live-room__header-left">
          <span className="live-room__live-dot" aria-hidden="true" />
          <div>
            <strong>Live en cours</strong>
            <span>
              <Users size={14} /> {participantCount} participant
              {participantCount > 1 ? 's' : ''}
            </span>
          </div>
          <span className="live-room__timer" aria-label="Durée du live">
            {formatDuration(elapsed)}
          </span>
        </div>
        <div className="live-room__header-actions">
          <Button
            variant={chatOpen ? 'primary' : 'ghost'}
            size="sm"
            icon={<MessageCircle size={15} />}
            onClick={() => setChatOpen((value) => !value)}
          >
            Discussion{unreadCount > 0 ? ` (${unreadCount})` : ''}
          </Button>
          {manageLiveId && (
            <Button
              variant={waiting.length > 0 ? 'primary' : 'ghost'}
              size="sm"
              icon={<Bell size={15} />}
              onClick={() => setWaitingOpen((value) => !value)}
            >
              Demandes{waiting.length > 0 ? ` (${waiting.length})` : ''}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={<Copy size={15} />}
            onClick={() => void copyLink()}
          >
            Copier le lien
          </Button>
          {manageLiveId && (
            <Button
              variant="outline"
              size="sm"
              icon={<Square size={14} />}
              loading={ending}
              disabled={busy}
              onClick={() => void endLiveSession()}
            >
              Terminer
            </Button>
          )}
          <Button
            variant="danger"
            size="sm"
            icon={<PhoneOff size={15} />}
            disabled={ending}
            onClick={() => void leave()}
          >
            Quitter
          </Button>
        </div>
      </header>

      {notice && (
        <div className="live-room__notice">
          <Alert tone="warning">{notice}</Alert>
        </div>
      )}

      <main
        className="live-room__stage"
        onDoubleClick={reactAtPointer}
        title="Double-cliquez pour réagir"
      >
        <div className="live-room__grid">
          <ParticipantTile
            participant={local}
            isLocal
            handRaised={handRaised}
          />
          {remotes.map((participant) => (
            <ParticipantTile
              key={participant.identity}
              participant={participant}
              isLocal={false}
              handRaised={Boolean(raisedHands[participant.identity])}
            />
          ))}
        </div>

        {remotes.length === 0 && (
          <p className="live-room__waiting">
            Vous êtes seul pour le moment. Les autres participants
            apparaîtront ici dès qu’ils rejoindront le live.
          </p>
        )}
      </main>

      <div className="live-room__reactions" aria-hidden="true">
        {floatingReactions.map((reaction) => (
          <span
            key={reaction.id}
            className="live-reaction"
            style={{
              left: `${reaction.left}px`,
              bottom: `${reaction.bottom}px`,
            }}
          >
            {reaction.emoji}
          </span>
        ))}
      </div>

      {chatOpen && (
        <aside className="live-room__chat-panel">
          <header className="live-room__chat-head">
            <span className="live-room__chat-head-icon">
              <MessageCircle size={18} />
            </span>
            <div className="live-room__chat-head-text">
              <strong>Discussion</strong>
              <span>
                {panelTab === 'qcm'
                  ? activePoll
                    ? `${Object.keys(activePoll.votes).length} réponse${
                        Object.keys(activePoll.votes).length === 1 ? '' : 's'
                      }${activePoll.closed ? ' · Terminé' : ''}`
                    : 'Aucun QCM en cours'
                  : chatMessages.length === 0
                    ? 'Soyez le premier à écrire'
                    : `${chatMessages.length} message${
                        chatMessages.length > 1 ? 's' : ''
                      }`}
              </span>
            </div>
            <button
              type="button"
              className="live-room__chat-close"
              onClick={() => setChatOpen(false)}
              aria-label="Fermer la discussion"
            >
              <X size={16} />
            </button>
          </header>

          <div
            className="live-room__chat-tabs"
            role="tablist"
            aria-label="Discussion et QCM"
          >
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'chat'}
              className={`live-room__chat-tab ${
                panelTab === 'chat' ? 'live-room__chat-tab--active' : ''
              }`}
              onClick={() => setPanelTab('chat')}
            >
              <MessageCircle size={15} />
              <span>Chat</span>
              {unreadCount > 0 && (
                <span className="live-room__chat-tab-badge">{unreadCount}</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'qcm'}
              className={`live-room__chat-tab ${
                panelTab === 'qcm' ? 'live-room__chat-tab--active' : ''
              }`}
              onClick={() => setPanelTab('qcm')}
            >
              <ListChecks size={15} />
              <span>QCM</span>
              {activePoll && !activePoll.closed && (
                <span className="live-room__chat-tab-badge">
                  {Object.keys(activePoll.votes).length}
                </span>
              )}
            </button>
          </div>

          {panelTab === 'qcm' && manageLiveId && (
            <button
              type="button"
              className="live-room__chat-qcm-button live-room__chat-qcm-button--wide"
              onClick={() => setPollDraftOpen((open) => !open)}
              aria-label={
                pollDraftOpen ? 'Fermer le formulaire QCM' : 'Créer un QCM'
              }
            >
              <Plus size={15} />
              <span>
                {pollDraftOpen ? 'Fermer le formulaire' : 'Créer un QCM'}
              </span>
            </button>
          )}

          {panelTab === 'qcm' && manageLiveId && pollDraftOpen && (
            <form className="live-room__poll-form" onSubmit={createPoll}>
              <strong>Créer un QCM</strong>
              <input
                value={pollQuestion}
                onChange={(event) => setPollQuestion(event.target.value)}
                placeholder="Question"
                maxLength={240}
                aria-label="Question du QCM"
                required
              />
              {pollOptions.map((option, index) => (
                <input
                  key={index}
                  value={option}
                  onChange={(event) =>
                    setPollOptions((current) =>
                      current.map((value, optionIndex) =>
                        optionIndex === index ? event.target.value : value,
                      ),
                    )
                  }
                  placeholder={`Choix ${index + 1}${index < 2 ? ' (obligatoire)' : ''}`}
                  maxLength={120}
                  aria-label={`Choix ${index + 1}`}
                  required={index < 2}
                />
              ))}
              <button type="submit" className="live-room__poll-submit">
                <Plus size={15} /> Lancer le QCM
              </button>
            </form>
          )}

          <div className="live-room__chat-messages">
            {panelTab === 'qcm' ? (
              activePoll ? (
                <section className="live-poll" aria-label="QCM en direct">
                <div className="live-poll__heading">
                  <span className="live-poll__icon" aria-hidden="true">
                    <ListChecks size={17} />
                  </span>
                  <div>
                    <strong>QCM en direct</strong>
                    <small>
                      {Object.keys(activePoll.votes).length} réponse
                      {Object.keys(activePoll.votes).length === 1 ? '' : 's'}
                      {activePoll.closed ? ' · Terminé' : ''}
                    </small>
                  </div>
                  {manageLiveId && !activePoll.closed && (
                    <button
                      type="button"
                      className="live-poll__close"
                      onClick={closePoll}
                      aria-label="Terminer le QCM"
                      title="Terminer le QCM"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
                <h3>{activePoll.question}</h3>
                <div className="live-poll__options">
                  {activePoll.options.map((option, index) => {
                    const voteCount = Object.values(activePoll.votes).filter(
                      (vote) => vote === index,
                    ).length
                    const totalVotes = Object.keys(activePoll.votes).length
                    const percent =
                      totalVotes > 0
                        ? Math.round((voteCount / totalVotes) * 100)
                        : 0
                    const selected =
                      activePoll.votes[local.identity] === index

                    return (
                      <button
                        key={`${activePoll.id}-${index}`}
                        type="button"
                        className={`live-poll__option ${
                          selected ? 'live-poll__option--selected' : ''
                        }`}
                        disabled={
                          activePoll.closed ||
                          activePoll.votes[local.identity] !== undefined
                        }
                        onClick={() => voteOnPoll(index)}
                        aria-pressed={selected}
                      >
                        <span className="live-poll__option-label">
                          <span>{option}</span>
                          {totalVotes > 0 && (
                            <strong>
                              {percent}% <small>({voteCount})</small>
                            </strong>
                          )}
                        </span>
                        {totalVotes > 0 && (
                          <span className="live-poll__bar">
                            <span style={{ width: `${percent}%` }} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                {activePoll.votes[local.identity] !== undefined && (
                  <p className="live-poll__thanks">Votre réponse a été prise en compte.</p>
                )}
              </section>
              ) : (
                <div className="live-room__chat-empty">
                  <span className="live-room__chat-empty-icon">
                    <ListChecks size={22} />
                  </span>
                  <p>Aucun QCM pour le moment.</p>
                  <small>
                    {manageLiveId
                      ? 'Créez un QCM pour interroger les participants en direct.'
                      : 'L’enseignant lancera un QCM pendant le live.'}
                  </small>
                </div>
              )
            ) : chatMessages.length === 0 ? (
              <div className="live-room__chat-empty">
                <span className="live-room__chat-empty-icon">
                  <MessageCircle size={22} />
                </span>
                <p>Aucun message pour le moment.</p>
                <small>Lancez la conversation avec les participants !</small>
              </div>
            ) : (
              chatMessages.map((message) => {
                const isSelf = message.identity === local.identity

                return (
                  <div
                    key={message.id}
                    className={`live-chat ${isSelf ? 'live-chat--self' : ''}`}
                  >
                    {!isSelf && (
                      <span className="live-chat__avatar">
                        {message.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="live-chat__body">
                      <div className="live-chat__meta">
                        <span className="live-chat__author">
                          {isSelf ? 'Vous' : message.name}
                        </span>
                        <time className="live-chat__time">
                          {formatTime(message.at)}
                        </time>
                      </div>
                      <p className="live-chat__text">{message.text}</p>
                    </div>
                  </div>
                )
              })
            )}
            <div ref={chatEndRef} />
          </div>

          {panelTab === 'chat' && (
            <form className="live-room__chat-form" onSubmit={sendChat}>
              <input
                value={chatDraft}
                onChange={(event) => setChatDraft(event.target.value)}
                placeholder="Écrire un message…"
                maxLength={500}
                aria-label="Message"
              />
              <button
                type="submit"
                disabled={!chatDraft.trim()}
                aria-label="Envoyer le message"
              >
                <Send size={17} />
              </button>
            </form>
          )}
        </aside>
      )}

      {manageLiveId && waitingOpen && (
        <aside className="live-room__waiting-panel">
          <header className="live-room__waiting-panel-head">
            <div>
              <strong>Demandes d’accès</strong>
              <span>Salle d’attente</span>
            </div>
            <button
              type="button"
              onClick={() => setWaitingOpen(false)}
              aria-label="Fermer la salle d’attente"
            >
              <X size={16} />
            </button>
          </header>

          {waitingError && (
            <p className="live-room__waiting-error">{waitingError}</p>
          )}

          {waitingLoading && waiting.length === 0 ? (
            <div className="live-room__waiting-loading">
              <Spinner size={22} />
            </div>
          ) : waiting.length === 0 ? (
            <p className="live-room__waiting-empty">
              Aucune demande en attente. Les nouvelles demandes apparaîtront
              ici automatiquement.
            </p>
          ) : (
            <ul className="live-room__waiting-list">
              {waiting.map((participant) => (
                <li key={participant.id}>
                  <span className="live-room__waiting-avatar">
                    {(participant.guest_name ?? 'I').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="live-room__waiting-identity">
                    <strong>{participant.guest_name ?? 'Invité'}</strong>
                    <small>{participant.guest_email ?? '—'}</small>
                  </span>
                  <span className="live-room__waiting-actions">
                    <button
                      type="button"
                      className="live-room__waiting-accept"
                      disabled={waitingBusy !== null}
                      onClick={() => void handleAdmit(participant)}
                      aria-label="Accepter"
                      title="Accepter"
                    >
                      <Check size={15} />
                    </button>
                    <button
                      type="button"
                      className="live-room__waiting-reject"
                      disabled={waitingBusy !== null}
                      onClick={() => void handleReject(participant)}
                      aria-label="Refuser"
                      title="Refuser"
                    >
                      <X size={15} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      )}

      <footer className="live-room__controls">
        <div className="live-room__reaction-dock" ref={reactionPickerRef}>
          <button
            type="button"
            className={`live-reaction-chip ${
              handRaised ? 'live-reaction-chip--active' : ''
            }`}
            onClick={toggleHand}
            aria-label={handRaised ? 'Baisser la main' : 'Lever la main'}
            aria-pressed={handRaised}
            title={handRaised ? 'Baisser la main' : 'Lever la main'}
          >
            <Hand size={18} />
          </button>

          <button
            type="button"
            className="live-reaction-chip live-reaction-chip--emoji"
            onClick={(event) =>
              sendReaction('👏', { x: event.clientX, y: event.clientY })
            }
            aria-label="Applaudir"
            title="Applaudir"
          >
            <span aria-hidden="true">👏</span>
          </button>

          <button
            type="button"
            className={`live-reaction-chip live-reaction-chip--smile ${
              emojiPickerOpen ? 'live-reaction-chip--active' : ''
            }`}
            onClick={() => setEmojiPickerOpen((open) => !open)}
            aria-label="Plus de réactions"
            aria-haspopup="menu"
            aria-expanded={emojiPickerOpen}
            title="Plus de réactions"
          >
            <Smile size={19} />
          </button>

          {QUICK_REACTIONS.filter(
            (reaction) => reaction.emoji !== '👏',
          ).map((reaction) => (
            <button
              key={reaction.emoji}
              type="button"
              className="live-reaction-chip live-reaction-chip--emoji"
              onClick={(event) =>
                sendReaction(reaction.emoji, {
                  x: event.clientX,
                  y: event.clientY,
                })
              }
              aria-label={reaction.label}
              title={reaction.label}
            >
              <span aria-hidden="true">{reaction.emoji}</span>
            </button>
          ))}

          {emojiPickerOpen && (
            <div
              className="live-reaction-picker"
              role="menu"
              aria-label="Choisir une réaction"
            >
              {PICKER_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  role="menuitem"
                  className="live-reaction-picker__item"
                  onClick={(event) => {
                    sendReaction(emoji, {
                      x: event.clientX,
                      y: event.clientY,
                    })
                    setEmojiPickerOpen(false)
                  }}
                  aria-label={`Réagir avec ${emoji}`}
                >
                  <span aria-hidden="true">{emoji}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="live-room__media-controls">
          <button
            type="button"
            className={`live-control ${micEnabled ? '' : 'live-control--off'}`}
            onClick={() => void toggleMicrophone()}
            disabled={busy}
            aria-label={micEnabled ? 'Couper le microphone' : 'Activer le microphone'}
            title={micEnabled ? 'Couper le microphone' : 'Activer le microphone'}
          >
            {micEnabled ? <Mic size={20} /> : <MicOff size={20} />}
          </button>

          <button
            type="button"
            className={`live-control ${cameraEnabled ? '' : 'live-control--off'}`}
            onClick={() => void toggleCamera()}
            disabled={busy}
            aria-label={cameraEnabled ? 'Couper la caméra' : 'Activer la caméra'}
            title={cameraEnabled ? 'Couper la caméra' : 'Activer la caméra'}
          >
            {cameraEnabled ? <Video size={20} /> : <VideoOff size={20} />}
          </button>

          <button
            type="button"
            className={`live-control ${sharing ? 'live-control--active' : ''}`}
            onClick={() => void toggleScreenShare()}
            disabled={busy}
            aria-label={sharing ? 'Arrêter le partage d’écran' : 'Partager mon écran'}
            title={sharing ? 'Arrêter le partage d’écran' : 'Partager mon écran'}
          >
            {sharing ? <MonitorOff size={20} /> : <MonitorUp size={20} />}
          </button>

          <button
            type="button"
            className="live-control live-control--leave"
            onClick={() => void leave()}
            aria-label="Quitter le live"
            title="Quitter le live"
          >
            <PhoneOff size={20} />
          </button>
        </div>
      </footer>
    </div>
  )
}
