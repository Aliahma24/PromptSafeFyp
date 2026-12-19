"""Root URL configuration for pure-Python MVVM PromptSafe."""
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("src.app.app_routes")),
]
