<template>
  <VBox tag="main" class="min-h-screen flex items-center justify-center px-4">
    <VStack gap="lg" class="w-full max-w-sm">
      <VStack gap="sm">
        <VTypography tag="h1" size="2xl" weight="bold">Sign in</VTypography>
        <VTypography tag="p" size="sm">
          Navigate your knowledge flow: from defining ambiguity to structured decision-making.
        </VTypography>
      </VStack>

      <form @submit.prevent="handleLogin">
        <VStack gap="md">
          <VStack gap="sm">
            <VTypography tag="label" size="sm" weight="semibold" for="username">
              Username
            </VTypography>
            <VInput
              id="username"
              v-model="username"
              name="username"
              autocomplete="username"
              :disabled="isSubmitting"
            />
          </VStack>

          <VStack gap="sm">
            <VTypography tag="label" size="sm" weight="semibold" for="password">
              Password
            </VTypography>
            <VInput
              id="password"
              v-model="password"
              name="password"
              type="password"
              autocomplete="current-password"
              :disabled="isSubmitting"
            />
          </VStack>

          <VTypography v-if="error" tag="p" size="sm" intent="danger" role="alert">
            {{ error }}
          </VTypography>

          <VButton
            type="submit"
            attention="primary"
            :loading="isSubmitting"
            :disabled="isSubmitting"
          >
            Sign in
          </VButton>
        </VStack>
      </form>
    </VStack>
  </VBox>
</template>

<script setup lang="ts">
import VButton from '@auraflux/design-system/components/atoms/buttons/VButton.vue';
import VInput from '@auraflux/design-system/components/atoms/forms/VInput.vue';
import VTypography from '@auraflux/design-system/components/atoms/indicators/VTypography.vue';
import VBox from '@auraflux/design-system/components/atoms/layout/VBox.vue';
import VStack from '@auraflux/design-system/components/atoms/layout/VStack.vue';
import { useAuthLogin } from '@auraflux/shared-core/composables/useAuthLogin';
import { goHome } from '@/utils/navigation';

const { username, password, error, isSubmitting, handleLogin } = useAuthLogin({
  redirectTo: null,
  onSuccess: goHome,
});
</script>
