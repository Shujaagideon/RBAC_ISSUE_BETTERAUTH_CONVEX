import * as React from 'react';
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
  Hr,
  Font,
} from '@react-email/components';

interface OrganizationInviteEmailProps {
  acceptUrl: string;
  invitationId: string;
  inviterEmail: string;
  inviterName: string;
  organizationName: string;
  role?: string;
  to: string;
}

const LOGO_URL = 'https://img.clerk.com/eyJ0eXBlIjoib3JnYW5pemF0aW9uTG9nbyIsImlpZCI6Im9yZ18ya3kzR2M3S2U5bHBxblBwV0x2aE1mQWxzaUsiLCJyaWQiOiJ1c2VyXzJreTVlQjVRV0xOVkVLNFdyT0hYQzFNbktzTiIsImluaXRpYWxzIjoiQVcifQ';

export default function OrganizationInviteEmail({
  acceptUrl = 'http://localhost:3000/w/acme-corp?invite=example',
  inviterName = 'Alex Doe',
  inviterEmail = 'inviter@example.com',
  organizationName = 'Acme Corp',
  role = 'member',
  to = 'user@example.com',
}: OrganizationInviteEmailProps) {
  const previewText = `${inviterName} has invited you to join ${organizationName}`;

  return (
    <Html>
      <Head>
        {/* Import the DM Sans font for clients that support it */}
        <Font
          fontFamily="DM Sans"
          fallbackFontFamily="Arial"
          webFont={{
            url: 'https://fonts.gstatic.com/s/dmsans/v11/rP2Hp2ywxg089M0Xb9I2Inc.woff2',
            format: 'woff2',
          }}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      <Preview>{previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={logoContainer}>
             <Img src={LOGO_URL} width="48" height="48" alt="Company Logo" />
          </Section>
          
          <Heading style={heading}>
            You're invited to join <strong>{organizationName}</strong>
          </Heading>
          
          <Text style={paragraph}>
            <strong>{inviterName}</strong> ({inviterEmail}) has invited you to join the <strong>{organizationName}</strong> organization.
          </Text>

          {role && role !== 'member' && (
            <Text style={paragraph}>
              You have been assigned the role of: <strong>{role.charAt(0).toUpperCase() + role.slice(1)}</strong>.
            </Text>
          )}

          <Section style={buttonContainer}>
            <Button style={button} href={acceptUrl}>
              Accept Invitation & Join Team
            </Button>
          </Section>

          <Text style={paragraphSmall}>
            This invitation was intended for <span style={highlight}>{to}</span>. If you were not expecting this, you can safely ignore this email. This link will expire in 7 days.
          </Text>
          
          <Hr style={hr} />
          
          <Text style={fallbackText}>
            If you're having trouble with the button above, copy and paste this URL into your web browser:
            <br />
            <Link href={acceptUrl} style={fallbackLink}>
              {acceptUrl}
            </Link>
          </Text>

          <Text style={footer}>
            ACME Industries Inc. • 123 Innovation Drive, Suite 456, Tech City
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

// These are your brand values from globals.css, converted to email-safe formats.
const BrandTheme = {
  background: '#FFFFFF',
  foreground: '#395856',
  card: '#FFFFFF',
  cardForeground: '#395856',
  primary: '#4CAF50',
  primaryForeground: '#FFFFFF',
  mutedForeground: '#778584',
  border: '#F5F7F7',
  fontFamily: "'DM Sans', Arial, sans-serif",
  radius: '8px', // 0.5rem converted to px
};

// All styles are now inline, using HEX codes and pixels.
const main: React.CSSProperties = {
  backgroundColor: BrandTheme.background,
  fontFamily: BrandTheme.fontFamily,
  margin: '0',
  padding: '24px 0',
};

const container: React.CSSProperties = {
  backgroundColor: BrandTheme.card,
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
  borderRadius: BrandTheme.radius,
  border: `1px solid ${BrandTheme.border}`,
  maxWidth: '560px',
};

const logoContainer: React.CSSProperties = {
  textAlign: 'center' as const,
  padding: '32px 0 24px',
};

const heading: React.CSSProperties = {
  fontSize: '28px',
  fontWeight: '400',
  lineHeight: '1.3',
  color: BrandTheme.cardForeground,
  textAlign: 'center' as const,
  padding: '0 32px',
};

const paragraph: React.CSSProperties = {
  fontSize: '16px',
  lineHeight: '1.5',
  color: BrandTheme.mutedForeground,
  padding: '0 40px',
  textAlign: 'center' as const,
  margin: '16px 0',
};

const paragraphSmall: React.CSSProperties = {
  ...paragraph,
  fontSize: '14px',
};

const highlight: React.CSSProperties = {
  color: BrandTheme.foreground,
  fontWeight: 'bold' as const,
};

const buttonContainer: React.CSSProperties = {
  textAlign: 'center' as const,
  margin: '24px 0 32px',
};

const button: React.CSSProperties = {
  backgroundColor: BrandTheme.cardForeground,
  borderRadius: BrandTheme.radius,
  color: BrandTheme.primaryForeground,
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '14px 28px',
  border: `1px solid ${BrandTheme.primary}`,
};

const hr: React.CSSProperties = {
  borderColor: BrandTheme.border,
  margin: '32px 0',
};

const fallbackText: React.CSSProperties = {
  color: BrandTheme.mutedForeground,
  fontSize: '12px',
  lineHeight: '20px',
  textAlign: 'left' as const,
  padding: '0 40px',
};

const fallbackLink: React.CSSProperties = {
  color: BrandTheme.mutedForeground,
  textDecoration: 'underline',
};

const footer: React.CSSProperties = {
  color: BrandTheme.mutedForeground,
  fontSize: '12px',
  lineHeight: '1.5',
  textAlign: 'center' as const,
  marginTop: '24px',
};