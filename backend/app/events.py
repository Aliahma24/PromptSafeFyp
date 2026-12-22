"""Async Server-Sent Events (SSE) broadcaster for real-time frontend updates."""
from __future__ import annotations

import asyncio
import json
from typing import Any


class EventBroadcaster:
    def __init__(self) -> None:
        self._subscribers: set[asyncio.Queue[tuple[str, dict[str, Any]]]] = set()

    def subscribe(self) -> asyncio.Queue[tuple[str, dict[str, Any]]]:
        q: asyncio.Queue[tuple[str, dict[str, Any]]] = asyncio.Queue(maxsize=100)
        self._subscribers.add(q)
        return q

    def unsubscribe(self, q: asyncio.Queue[tuple[str, dict[str, Any]]]) -> None:
        self._subscribers.discard(q)

    def publish(self, event_name: str, payload: dict[str, Any] | None = None) -> None:
        data = payload or {}
        dead: list[asyncio.Queue[tuple[str, dict[str, Any]]]] = []
        for q in list(self._subscribers):
            try:
                q.put_nowait((event_name, data))
            except asyncio.QueueFull:
                dead.append(q)
        for q in dead:
            self._subscribers.discard(q)

    @staticmethod
    def format_sse(event_name: str, payload: dict[str, Any]) -> str:
        return f"event: {event_name}\ndata: {json.dumps(payload)}\n\n"


broadcaster = EventBroadcaster()
