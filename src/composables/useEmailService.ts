export interface Email {
  name: string
  clientName: string
  senderEmail: string
  message: string
  flag: string
}

export type EmailInput = Pick<Email, 'name' | 'senderEmail' | 'message'>

interface EmailResponse {
  status: string
}

export class EmailServiceError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'EmailServiceError'
  }
}

export function useEmailService() {
  const emailUrl = import.meta.env.VITE_EMAIL_URL

  // Resolves only when the API confirms success; throws in every other case.
  const sendMessage = async ({
    name,
    senderEmail,
    message,
  }: EmailInput): Promise<EmailResponse> => {
    const fullMessage: Email = {
      // the API uses clientName to decide who gets the email
      clientName: 'portfolio',
      name,
      senderEmail,
      message,
      flag: 'This email was sent from the portolio contact form',
    }

    const res = await fetch(emailUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(fullMessage),
    })

    // a proxy or crashed server may answer with a non-JSON body
    const json = await res.json().catch(() => null)
    if (!res.ok || json?.status !== 'success') {
      throw new EmailServiceError(json?.error ?? 'Unexpected response from email API', res.status)
    }

    return json
  }

  return {
    sendMessage,
  }
}
