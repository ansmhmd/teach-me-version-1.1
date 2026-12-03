import { JitsiMeeting } from '@jitsi/react-sdk';
import { Loader2 } from 'lucide-react';

const JITSI_DOMAIN = import.meta.env.VITE_JITSI_DOMAIN || 'meet.jit.si';

interface JitsiRoomProps {
  roomName: string;
  displayName: string;
  onReadyToClose?: () => void;
  height?: string;
}

function Spinner() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-400">
      <Loader2 className="w-8 h-8 animate-spin text-primary-500 mb-3" />
      <p className="text-sm font-medium">Joining room...</p>
    </div>
  );
}

export default function JitsiRoom({ roomName, displayName, onReadyToClose, height = '500px' }: JitsiRoomProps) {
  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 bg-black" style={{ height }}>
      <JitsiMeeting
        domain={JITSI_DOMAIN}
        roomName={roomName}
        spinner={Spinner}
        configOverwrite={{
          startWithAudioMuted: true,
          startWithVideoMuted: false,
          prejoinPageEnabled: false,
          disableDeepLinking: true,
          disableInviteFunctions: true,
          enableInsecureRoomNameWarning: false,
        }}
        interfaceConfigOverwrite={{
          SHOW_JITSI_WATERMARK: false,
          SHOW_BRAND_WATERMARK: false,
          SHOW_POWERED_BY: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          TOOLBAR_ALWAYS_VISIBLE: true,
          DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
          FILM_STRIP_MAX_HEIGHT: 120,
        }}
        userInfo={{ displayName, email: '' }}
        onReadyToClose={onReadyToClose}
      />
    </div>
  );
}

export function generateRoomName(bookingId: string): string {
  return `teachme-${bookingId}`;
}
