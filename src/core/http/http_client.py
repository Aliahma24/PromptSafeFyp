"""HTTP response helpers for Django REST endpoints. Mirrors frontend/src/core/http/httpClient.ts."""
from rest_framework.response import Response
from rest_framework import status


def json_ok(data) -> Response:
    return Response(data, status=status.HTTP_200_OK)


def json_error(message: str, status_code: int = status.HTTP_400_BAD_REQUEST) -> Response:
    return Response({"detail": message}, status=status_code)
