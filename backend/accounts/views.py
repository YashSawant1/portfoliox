from django.conf import settings
from django.contrib.auth import (
    get_user_model,
)

from google.auth.transport import (
    requests as google_requests,
)

from google.oauth2 import id_token

from rest_framework import status

from rest_framework.generics import (
    CreateAPIView,
    RetrieveUpdateAPIView,
)

from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
)

from rest_framework.response import (
    Response,
)

from rest_framework.views import APIView

from rest_framework_simplejwt.tokens import (
    RefreshToken,
)

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
)

from .serializers import (
    ForgotPasswordSerializer,
    PortfolioTokenObtainPairSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserSerializer,
)

from .services import (
    send_password_reset_email,
)


User = get_user_model()


def create_tokens_for_user(user):
    refresh = RefreshToken.for_user(
        user
    )

    return {
        "refresh": str(refresh),
        "access": str(
            refresh.access_token
        ),
    }


class RegisterView(
    CreateAPIView
):
    queryset = User.objects.all()

    serializer_class = (
        RegisterSerializer
    )

    permission_classes = [
        AllowAny
    ]


class LoginView(
    TokenObtainPairView
):
    serializer_class = (
        PortfolioTokenObtainPairSerializer
    )

    permission_classes = [
        AllowAny
    ]


class ProfileView(
    RetrieveUpdateAPIView
):
    serializer_class = (
        UserSerializer
    )

    permission_classes = [
        IsAuthenticated
    ]

    def get_object(self):
        return self.request.user


class LogoutView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):
        refresh_token = (
            request.data.get(
                "refresh"
            )
        )

        if not refresh_token:
            return Response(
                {
                    "detail":
                        (
                            "Refresh token "
                            "is required."
                        )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        try:
            RefreshToken(
                refresh_token
            ).blacklist()

            return Response(
                {
                    "detail":
                        (
                            "Logged out "
                            "successfully."
                        )
                }
            )

        except Exception:
            return Response(
                {
                    "detail":
                        (
                            "Invalid refresh "
                            "token."
                        )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )


class ForgotPasswordView(
    APIView
):
    permission_classes = [
        AllowAny
    ]

    def post(self, request):
        serializer = (
            ForgotPasswordSerializer(
                data=request.data
            )
        )

        serializer.is_valid(
            raise_exception=True
        )

        email = (
            serializer
            .validated_data[
                "email"
            ]
            .lower()
            .strip()
        )

        try:
            user = User.objects.get(
                email=email,
                is_active=True,
            )

            send_password_reset_email(
                user
            )

        except User.DoesNotExist:
            pass

        # Deliberately same response even
        # when user doesn't exist.
        return Response(
            {
                "detail":
                    (
                        "If an account exists "
                        "for that email, a "
                        "password reset link "
                        "has been sent."
                    )
            }
        )


class ResetPasswordView(
    APIView
):
    permission_classes = [
        AllowAny
    ]

    def post(self, request):
        serializer = (
            ResetPasswordSerializer(
                data=request.data
            )
        )

        serializer.is_valid(
            raise_exception=True
        )

        serializer.save()

        return Response(
            {
                "detail":
                    (
                        "Password reset "
                        "successfully."
                    )
            }
        )


class GoogleLoginView(APIView):
    permission_classes = [
        AllowAny
    ]

    def post(self, request):
        credential = (
            request.data.get(
                "credential"
            )
        )

        if not credential:
            return Response(
                {
                    "detail":
                        (
                            "Google credential "
                            "is required."
                        )
                },
                status=400,
            )

        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {
                    "detail":
                        (
                            "Google login is "
                            "not configured."
                        )
                },
                status=503,
            )

        try:
            google_user = (
                id_token.verify_oauth2_token(
                    credential,
                    google_requests.Request(),
                    settings.GOOGLE_CLIENT_ID,
                )
            )

            email = (
                google_user
                .get("email", "")
                .lower()
                .strip()
            )

            if not email:
                return Response(
                    {
                        "detail":
                            (
                                "Google account "
                                "does not provide "
                                "an email."
                            )
                    },
                    status=400,
                )

            user, created = (
                User.objects.get_or_create(
                    email=email,
                    defaults={
                        "first_name":
                            google_user.get(
                                "given_name",
                                "",
                            ),

                        "last_name":
                            google_user.get(
                                "family_name",
                                "",
                            ),

                        "profile_image_url":
                            google_user.get(
                                "picture",
                                "",
                            ),

                        "google_account":
                            True,
                    },
                )
            )

            if not created:
                changed = False

                if not user.google_account:
                    user.google_account = True
                    changed = True

                picture = google_user.get(
                    "picture"
                )

                if (
                    picture
                    and not user
                    .profile_image_url
                ):
                    user.profile_image_url = (
                        picture
                    )
                    changed = True

                if changed:
                    user.save()

            tokens = (
                create_tokens_for_user(
                    user
                )
            )

            return Response(
                {
                    **tokens,
                    "user":
                        UserSerializer(
                            user
                        ).data,
                }
            )

        except ValueError:
            return Response(
                {
                    "detail":
                        (
                            "Invalid Google "
                            "credential."
                        )
                },
                status=400,
            )