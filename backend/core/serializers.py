from rest_framework import serializers
from .models import (
    User, Profile, Income, Expense, Budget, 
    SavingsGoal, Notification
)

# --- Auth & Profile Serializers ---
class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ('monthly_income', 'currency', 'preferences')

class UserSerializer(serializers.ModelSerializer):
    profile = ProfileSerializer(required=False) # Changed to allow updates

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'role', 'profile')

    def update(self, instance, validated_data):
        # Handle nested profile update
        profile_data = validated_data.pop('profile', None)
        if profile_data:
            profile = instance.profile
            profile.monthly_income = profile_data.get('monthly_income', profile.monthly_income)
            profile.currency = profile_data.get('currency', profile.currency)
            profile.save()
        
        # Update User fields
        instance.username = validated_data.get('username', instance.username)
        instance.email = validated_data.get('email', instance.email)
        instance.save()
        return instance

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'role')

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        Profile.objects.create(user=user)
        return user

# --- Expense, Income & Budget Serializers ---
class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = '__all__'
        read_only_fields = ['user']

class IncomeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Income
        fields = '__all__'
        read_only_fields = ['user']

class BudgetSerializer(serializers.ModelSerializer):
    class Meta:
        model = Budget
        fields = '__all__'
        read_only_fields = ['user']

# --- Savings Goal & Notification Serializers ---
class SavingsGoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavingsGoal
        fields = '__all__'
        read_only_fields = ['user']

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'
        read_only_fields = ['user']