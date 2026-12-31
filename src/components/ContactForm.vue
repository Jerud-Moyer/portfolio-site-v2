<script setup lang="ts">
import { EmailServiceError, useEmailService, type EmailInput } from '@/composables/useEmailService'
import { ref, computed } from 'vue'

const props = defineProps({
  formRevealed: {
    type: Boolean,
    required: true,
  },
})

// limits enforced by the email API
const MAX_NAME_LENGTH = 100
const MAX_MESSAGE_LENGTH = 5000
// a single address like name@example.com
const EMAIL_PATTERN = /^[^\s@,;<>]+@[^\s@,;<>.]+(\.[^\s@,;<>.]+)+$/

const emailService = useEmailService()

const formOpacity = computed(() => (props.formRevealed ? '1' : '0'))

const name = ref<string>('')
const email = ref<string>('')
const message = ref<string>('')
const feedBack = ref<string>('')
const showFeedback = ref<boolean>(false)
const encounteredError = ref<boolean>(false)
const isSending = ref<boolean>(false)

const userInput = computed<EmailInput>(() => ({
  name: name.value.trim(),
  senderEmail: email.value.trim(),
  message: message.value.trim(),
}))

const clearForm = () => {
  name.value = ''
  email.value = ''
  message.value = ''
}

const getValidationError = ({ name, senderEmail, message }: EmailInput): string | null => {
  if (!name || !senderEmail || !message) return 'Please fill out all fields.'
  if (name.length > MAX_NAME_LENGTH) {
    return `Please keep your name to ${MAX_NAME_LENGTH} characters or fewer.`
  }
  if (!EMAIL_PATTERN.test(senderEmail)) {
    return 'Please enter a valid email address, like name@example.com.'
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return `Please shorten your message to ${MAX_MESSAGE_LENGTH} characters (currently ${message.length}).`
  }
  return null
}

const getSendErrorMessage = (err: unknown): string => {
  if (err instanceof EmailServiceError) {
    if (err.status === 400) return err.message
    if (err.status === 429) {
      return 'Too many messages sent. Please wait 15 minutes and try again.'
    }
  }
  return 'There was a problem sending your message, please try again.'
}

const showMessage = (text: string, isError: boolean) => {
  feedBack.value = text
  encounteredError.value = isError
  showFeedback.value = true
}

const handleSendEmail = async () => {
  if (isSending.value) return
  showFeedback.value = false

  const validationError = getValidationError(userInput.value)
  if (validationError) {
    showMessage(validationError, true)
    return
  }

  isSending.value = true
  try {
    await emailService.sendMessage(userInput.value)
    clearForm()
    showMessage('Thank you!', false)
  } catch (err) {
    console.error(err)
    showMessage(getSendErrorMessage(err), true)
  } finally {
    isSending.value = false
  }
}
</script>

<template>
  <div
    class="glass relative w-[90vw] sm:w-[50vw] rounded-4xl bg-white/5 backdrop-blur-lg backdrop-brightness-85 p-4"
    :style="{
      opacity: formOpacity,
      transition: 'opacity 300ms ease',
    }"
  >
    <div class="inner-glass flex flex-col text-pale-slate relative rounded-4xl w-full h-full">
      <p class="text-4xl p-4 w-full font-inconsolata font-bold text-shadow-sm text-shadow-graphite">
        Contact Me
      </p>
      <div class="flex flex-col grow justify-around">
        <div class="flex flex-col md:flex-row justify-between w-full gap-8 p-8">
          <FloatLabel variant="on" class="md:w-1/2 shadow-md shadow-gunmetal">
            <label>Your Name</label>
            <InputText class="w-full" v-model="name" />
          </FloatLabel>
          <FloatLabel variant="on" class="md:w-1/2 shadow-md shadow-gunmetal">
            <label>Your Email</label>
            <InputText class="w-full" v-model="email" />
          </FloatLabel>
        </div>
        <div class="flex w-full px-8">
          <FloatLabel variant="on" class="w-full">
            <label>Your Message</label>
            <TextArea :rows="7" class="w-full shadow-md shadow-gunmetal" v-model="message" />
          </FloatLabel>
        </div>
        <div class="p-8 flex items-center justify-end gap-4">
          <p
            v-if="showFeedback"
            class="grow animate-fade-in font-montserrat font-bold text-center text-shadow-sm text-shadow-lemon-chiffon"
            :class="
              encounteredError
                ? 'text-sm sm:text-base text-red-800'
                : 'text-2xl sm:text-4xl text-graphite'
            "
            role="status"
          >
            {{ feedBack }}
          </p>
          <Button
            :label="isSending ? 'Sending...' : 'Submit'"
            :disabled="isSending"
            variant="outlined"
            severity="secondary"
            class="shrink-0 shadow-md shadow-gunmetal"
            @click="handleSendEmail()"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.glass {
  box-shadow:
    inset 1px 1px 0 rgba(255, 255, 255, 0.25),
    inset -3px -3px 0 rgba(0, 0, 0, 0.25);
}

.inner-glass::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px; /* border thickness */
  background: linear-gradient(
    315deg,
    rgba(255, 255, 255, 0.2) 0%,
    rgba(255, 255, 255, 0.2) 5%,
    transparent 15%,
    transparent 15%
  );
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}
</style>
