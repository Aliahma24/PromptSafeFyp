"""In-process publish/subscribe event bus. Mirrors frontend/src/core/realtime/liveEventBus.ts."""
from collections import defaultdict
from typing import Callable

_listeners: dict[str, list[Callable[[], None]]] = defaultdict(list)


def subscribe(event: str, callback: Callable[[], None]) -> Callable[[], None]:
    _listeners[event].append(callback)

    def unsubscribe() -> None:
        if callback in _listeners[event]:
            _listeners[event].remove(callback)

    return unsubscribe


def publish(event: str) -> None:
    for callback in list(_listeners.get(event, [])):
        callback()
