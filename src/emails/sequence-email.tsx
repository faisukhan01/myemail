import {
  Html,
  Body,
  Preview,
  Container,
  Section,
  Text,
  Link,
  Hr,
} from "@react-email/components";

export function SequenceEmail(params: {
  preview: string;
  body: string;
  senderName: string;
}) {
  return (
    <Html lang="en">
      <Preview>{params.preview}</Preview>
      <Body
        style={{
          backgroundColor: "#0b0b0f",
          fontFamily: "Inter, Helvetica, Arial, sans-serif",
          color: "#e4e4e7",
          margin: 0,
          padding: "32px 16px",
        }}
      >
        <Container style={{ maxWidth: 560, margin: "0 auto" }}>
          <Section
            style={{
              backgroundColor: "#131318",
              borderRadius: 12,
              border: "1px solid #26262e",
              padding: "32px 28px",
            }}
          >
            <Text
              style={{
                fontSize: 15,
                lineHeight: "26px",
                whiteSpace: "pre-wrap",
                margin: 0,
                color: "#e4e4e7",
              }}
            >
              {params.body}
            </Text>
          </Section>
          <Hr style={{ borderColor: "#26262e", margin: "24px 0 12px" }} />
          <Text style={{ fontSize: 12, color: "#71717a", margin: 0 }}>
            {params.senderName} · sent with LeadPilot ·{" "}
            <Link href="#" style={{ color: "#818cf8", textDecoration: "none" }}>
              reply to this email
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default SequenceEmail;
