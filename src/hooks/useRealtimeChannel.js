import { useEffect, useRef, useState } from "react";
import { createRealtimeClient } from "../realtime/client";

export function useRealtimeChannel({
  channel,
  event,
  onMessage,
}) {
  const [status, setStatus] =
    useState("connecting");

  const callbackRef = useRef(onMessage);
  callbackRef.current = onMessage;

  useEffect(() => {
    const client = createRealtimeClient({
      onStatus: setStatus,
    });

    const removeListener = client.on(
      event,
      (data) => callbackRef.current?.(data),
    );

    client.connect();
    const unsubscribe =
      client.subscribe(channel);

    return () => {
      unsubscribe();
      removeListener();
      client.close();
    };
  }, [channel, event]);

  return status;
}
