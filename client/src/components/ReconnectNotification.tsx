import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket';
import { AlertCircle, CheckCircle, Loader } from 'lucide-react';

type ConnectionStatus = 'connected' | 'disconnected' | 'reconnecting';

/**
 * Component that displays connection status and handles reconnection UX
 * Shows notifications when connection is lost or restored
 */
export function ReconnectNotification() {
  const [status, setStatus] = useState<ConnectionStatus>('connected');
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleConnect = () => {
      setStatus('connected');
      setReconnectAttempt(0);
    };

    const handleDisconnect = () => {
      setStatus('disconnected');
    };

    const handleConnectError = () => {
      setStatus('reconnecting');
      setReconnectAttempt((prev) => prev + 1);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
    };
  }, []);

  if (status === 'connected') {
    return null;
  }

  return (
    <div
      className={`fixed bottom-4 right-4 p-4 rounded-lg shadow-lg flex items-center gap-3 ${
        status === 'disconnected'
          ? 'bg-red-50 border border-red-200 text-red-800'
          : 'bg-yellow-50 border border-yellow-200 text-yellow-800'
      }`}
    >
      {status === 'disconnected' ? (
        <>
          <AlertCircle className="h-5 w-5" />
          <div>
            <p className="font-semibold">Connection Lost</p>
            <p className="text-sm">Attempting to reconnect...</p>
          </div>
        </>
      ) : (
        <>
          <Loader className="h-5 w-5 animate-spin" />
          <div>
            <p className="font-semibold">Reconnecting</p>
            <p className="text-sm">Attempt {reconnectAttempt}</p>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Hook to get current connection status
 */
export function useConnectionStatus() {
  const [status, setStatus] = useState<ConnectionStatus>('connected');

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleConnect = () => setStatus('connected');
    const handleDisconnect = () => setStatus('disconnected');
    const handleConnectError = () => setStatus('reconnecting');

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
    };
  }, []);

  return status;
}
