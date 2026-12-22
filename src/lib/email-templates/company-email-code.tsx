import * as React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  code?: string
  companyName?: string
}

const CompanyEmailCode = ({ code, companyName }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your BlueLink business email code</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Confirm your business email</Heading>
        <Text style={text}>
          Enter this code on BlueLink to confirm this address for {companyName || 'your company'}:
        </Text>
        <Text style={codeStyle}>{code || '------'}</Text>
        <Text style={text}>The code works for 10 minutes.</Text>
        <Text style={footer}>
          If you didn't ask to register a company on BlueLink, you can ignore this email.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: CompanyEmailCode,
  subject: 'Your BlueLink business email code',
  displayName: 'Business email code',
  previewData: { code: '482913', companyName: 'Cool Breeze AC Services' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Inter, Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#14181f', margin: '0 0 20px' }
const text = { fontSize: '14px', color: '#4b5563', lineHeight: '1.5', margin: '0 0 16px' }
const codeStyle = { fontSize: '30px', fontWeight: 'bold' as const, letterSpacing: '6px', color: '#1d5fe0', margin: '0 0 16px' }
const footer = { fontSize: '12px', color: '#8a8f98', margin: '28px 0 0' }
