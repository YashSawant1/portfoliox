from django.contrib.auth import (
    get_user_model,
    password_validation,
)

from django.contrib.auth.tokens import (
    default_token_generator,
)

from django.utils.encoding import (
    force_str,
)

from django.utils.http import (
    urlsafe_base64_decode,
)

from rest_framework import serializers

from rest_framework_simplejwt.serializers import (
    TokenObtainPairSerializer,
)


User = get_user_model()


class RegisterSerializer(
    serializers.ModelSerializer
):
    password = serializers.CharField(
        write_only=True,
        min_length=8,
    )

    password_confirm = serializers.CharField(
        write_only=True,
        min_length=8,
    )

    class Meta:
        model = User

        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "phone",
            "risk_profile",
            "password",
            "password_confirm",
        )

        read_only_fields = (
            "id",
        )

    def validate_email(self, value):
        return value.lower().strip()

    def validate(self, attrs):
        if (
            attrs["password"]
            != attrs["password_confirm"]
        ):
            raise serializers.ValidationError(
                {
                    "password_confirm":
                        "Passwords do not match."
                }
            )

        password_validation.validate_password(
            attrs["password"]
        )

        return attrs

    def create(self, validated_data):
        validated_data.pop(
            "password_confirm"
        )

        password = validated_data.pop(
            "password"
        )

        return User.objects.create_user(
            password=password,
            **validated_data,
        )


class UserSerializer(
    serializers.ModelSerializer
):
    full_name = serializers.ReadOnlyField()

    class Meta:
        model = User

        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "phone",
            "risk_profile",
            "profile_image_url",
            "google_account",
            "date_joined",
        )

        read_only_fields = (
            "id",
            "email",
            "google_account",
            "date_joined",
        )


class PortfolioTokenObtainPairSerializer(
    TokenObtainPairSerializer
):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(
            user
        )

        token["email"] = user.email
        token["first_name"] = (
            user.first_name
        )
        token["full_name"] = (
            user.full_name
        )

        return token

    def validate(self, attrs):
        data = super().validate(
            attrs
        )

        data["user"] = (
            UserSerializer(
                self.user
            ).data
        )

        return data


class ForgotPasswordSerializer(
    serializers.Serializer
):
    email = serializers.EmailField()


class ResetPasswordSerializer(
    serializers.Serializer
):
    uid = serializers.CharField()

    token = serializers.CharField()

    password = serializers.CharField(
        write_only=True,
        min_length=8,
    )

    password_confirm = serializers.CharField(
        write_only=True,
        min_length=8,
    )

    def validate(self, attrs):
        if (
            attrs["password"]
            != attrs["password_confirm"]
        ):
            raise serializers.ValidationError(
                {
                    "password_confirm":
                        "Passwords do not match."
                }
            )

        try:
            user_id = force_str(
                urlsafe_base64_decode(
                    attrs["uid"]
                )
            )

            user = User.objects.get(
                pk=user_id
            )

        except (
            User.DoesNotExist,
            ValueError,
            TypeError,
            OverflowError,
        ):
            raise serializers.ValidationError(
                {
                    "token":
                        "Invalid reset link."
                }
            )

        if not (
            default_token_generator
            .check_token(
                user,
                attrs["token"],
            )
        ):
            raise serializers.ValidationError(
                {
                    "token":
                        (
                            "This password reset "
                            "link is invalid or "
                            "has expired."
                        )
                }
            )

        password_validation.validate_password(
            attrs["password"],
            user=user,
        )

        attrs["user"] = user

        return attrs

    def save(self):
        user = self.validated_data[
            "user"
        ]

        user.set_password(
            self.validated_data[
                "password"
            ]
        )

        user.save(
            update_fields=[
                "password"
            ]
        )

        return user