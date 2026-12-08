import { useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { getCard, getProfile, verifyCard } from "../../../api/employee";
import type { EmployeeCredentialReasonCode } from "../../../domains/employee";
import { usePhotoUrl, useResource } from "../../../hooks";
import { InternetWatcher } from "../../components/internetwatcher/InternetWatcher";
import PageLayout from "../../components/page/PageLayout";
import { Status } from "../Status";
import CardFlip from "../../components/cardFlip/CardFlip";
import styles from "./card.module.css";
import qr from "../digitalStudentScan/styleQrCode.module.css";
import validation from "../validacao/style.module.css";

const perfilDefault = "/perfil_default.png";
const logoFatecPreto = "/fatec_itaquera_logo_preto.png";
const logoFatecBranco = "/fatec_itaquera_logo.png";
const logoCps = "/cps_logo_cor.png";
const logoCpsBranco = "/cps_logo_br.png";

const reasonLabels: Partial<Record<EmployeeCredentialReasonCode, string>> = {
  ACCOUNT_BLOCKED: "Conta bloqueada.",
  ACCOUNT_ARCHIVED: "Conta arquivada.",
  ADMISSION_FUTURE: "O vínculo ainda não começou.",
  NO_ACTIVE_ASSIGNMENT: "Nenhuma função vigente.",
  PHOTO_PENDING: "Foto em análise.",
  PHOTO_REJECTED: "Foto reprovada.",
  PHOTO_MISSING: "Foto aprovada indisponível.",
};
const reason = (code: EmployeeCredentialReasonCode | null, kind?: string) =>
  kind === "PENDING_EXTENSION"
    ? "Validade pendente de prorrogação. Aguarde a regularização pela Secretaria."
    : (code && reasonLabels[code]) ||
      "Carteirinha indisponível para validação.";
const civilDate = (date: string | null | undefined) =>
  date ? date.split("-").reverse().join("/") : "Não informada";
const validity = (kind: string, until: string | null) =>
  until
    ? civilDate(until)
    : kind === "PENDING_EXTENSION"
      ? "Pendente prorrogação"
      : kind === "INDETERMINATE"
        ? "Indeterminada"
        : "Indisponível";
const assignmentStatus = {
  REVIEW_REQUIRED: "Regularização contratual pendente",
  PENDING_EXTENSION: "Pendente prorrogação",
  ACTIVE: "Ativa",
  FUTURE: "Futura",
  EXPIRED: "Vencida",
  ENDED: "Encerrada",
  ARCHIVED: "Arquivada",
};
const verificationUrl = (raw: string) => {
  try {
    const url = new URL(raw, window.location.origin);
    return ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      url.pathname.startsWith("/funcionarios/verificar/")
      ? url.href
      : "";
  } catch {
    return "";
  }
};

function BarcodeDecoration() {
  return (
    <div className={styles.barcodeContainer} aria-hidden="true">
      {Array.from({ length: 60 }, (_, i) => (
        <div
          key={i}
          className={styles.barcodeLine}
          style={{
            width: i % 4 === 0 ? "3px" : "1px",
            marginRight: "1px",
            opacity: i % 7 === 0 ? 0.5 : 1,
          }}
        />
      ))}
    </div>
  );
}
export function CardScreen() {
  const navigate = useNavigate(),
    result = useResource(getCard),
    profile = useResource(getProfile);
  const [back, setBack] = useState(false);
  const card = result.data;
  const photoSrc = usePhotoUrl(card?.approvedPhotoUrl);
  if (!card)
    return (
      <PageLayout title="Carteirinha" backTo="/">
        <Status {...result} />
      </PageLayout>
    );
  const validationUrl = !result.error && verificationUrl(card.verificationUrl);
  const roles =
    card.activeAssignments.map((a) => a.title).join(" · ") ||
    "Nenhuma função vigente";
  return (
    <main className={styles.container}>
      <div className={styles.appWrapper}>
        <header className={styles.header}>
          <button
            aria-label="Voltar ao menu"
            className={styles.backButton}
            onClick={() => navigate("/")}
          >
            <ArrowLeft size={24} color="white" strokeWidth={3} />
          </button>
          <img
            src="/iconCarteirinha.png"
            alt="Carteirinha"
            style={{ width: 30 }}
          />
          <h1 className={styles.headerTitle}>Carteirinha</h1>
          <div style={{ width: 44 }} />
        </header>
        <InternetWatcher />
        <Status {...result} />
        <div className={styles.cardStage}>
          <CardFlip
            frontLabel="Frente da carteirinha"
            backLabel="Verso da carteirinha"
            hideHint
            onSideChange={setBack}
            viewportClassName={styles.cardViewport}
            innerClassName={styles.cardInner}
            frontClassName={styles.cardFace + " " + styles.faceFront}
            backClassName={styles.cardFace + " " + styles.faceBack}
            front={
              <>
                <div className={styles.frontBlock1}>
                  <img
                    src={logoFatecPreto}
                    className={styles.fatecLogoFront}
                    alt="Fatec"
                  />
                </div>
                <div className={styles.frontBlock2}>
                  <div className={styles.photoColumn}>
                    <div className={styles.photoFrame}>
                      <img
                        src={photoSrc || perfilDefault}
                        alt="Fotografia do funcionário"
                        onError={(e) => {
                          if (!e.currentTarget.src.endsWith(perfilDefault))
                            e.currentTarget.src = perfilDefault;
                        }}
                      />
                    </div>
                  </div>
                  <div
                    className={
                      styles.infoColumn +
                      " " +
                      (card.displayName.length > 36 || roles.length > 55
                        ? styles.compact
                        : "")
                    }
                  >
                    <h2 className={styles.studentName}>
                      {card.displayName || "Nome não informado"}
                    </h2>
                    <p className={styles.courseName} title={roles}>
                      Função: {roles}
                    </p>
                    <div className={styles.dataGrid}>
                      <div className={styles.dataItem}>
                        <label>
                          Matrícula:{" "}
                          {card.registrationNumber || "Não informada"}
                        </label>
                      </div>
                      <div className={styles.dataItem}>
                        <label>
                          VAL:{" "}
                          {validity(
                            card.credential.validityKind,
                            card.credential.validUntil,
                          )}
                        </label>
                      </div>
                      <div className={styles.dataItem}>
                        <label>Admissão: {civilDate(card.admissionDate)}</label>
                      </div>
                      <div className={styles.dataItem}>
                        <label>Unidade: {card.institutionName}</label>
                      </div>
                    </div>
                    <div className={styles.statusBox}>
                      <span
                        className={styles.statusPill}
                        style={{
                          backgroundColor: card.credential.valid
                            ? "#2ecc71"
                            : "#BA1A1A",
                        }}
                      >
                        {card.credential.valid ? "VÁLIDA" : "INVÁLIDA"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className={styles.frontBlock3}>
                  <img src={logoCps} alt="CPS" className={styles.footerLogo} />
                </div>
              </>
            }
            back={
              <>
                <div className={styles.backBlock1}>
                  <div className={styles.backHeader}>
                    <img
                      src={logoFatecBranco}
                      alt="Fatec"
                      className={styles.logoFatecBack}
                    />
                    <img
                      src={logoCpsBranco}
                      alt="CPS"
                      className={styles.logoCpsBack}
                    />
                  </div>
                  <div className={styles.backMainRow}>
                    <div className={styles.institutionBox}>
                      <div className={styles.backInfoCard}>
                        <p className={styles.instSub}>{card.institutionName}</p>
                        <p className={styles.instSub}>
                          Matrícula:{" "}
                          {card.registrationNumber || "Não informada"} ·
                          Admissão: {civilDate(card.admissionDate)}
                        </p>
                        <p className={styles.instSub}>
                          VAL:{" "}
                          {validity(
                            card.credential.validityKind,
                            card.credential.validUntil,
                          )}{" "}
                          · RG: {profile.data?.rg?.trim() || "Não informado"}
                        </p>
                      </div>
                      <div className={styles.instructions}>
                        <p>
                          <ArrowRight color="white" size={15} />
                          Documento pessoal e intransferível
                        </p>
                        <p>
                          <ArrowRight color="white" size={15} />
                          Validação via QR Code
                        </p>
                      </div>
                    </div>
                    <div className={styles.qrContainer}>
                      {card.credential.valid && validationUrl ? (
                        <QRCodeSVG
                          value={validationUrl}
                          size={70}
                          title="QR Code da carteirinha"
                        />
                      ) : (
                        <div className={styles.qrBlocked}>
                          <AlertCircle size={30} />
                          <span>QR indisponível</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className={styles.backBlock2}>
                  <p className={styles.backUrl}>https://www.cps.sp.gov.br</p>
                  <BarcodeDecoration />
                </div>
              </>
            }
          />
        </div>
        <p className={styles.flipHint}>Toque para virar a carteirinha</p>
        <div className={styles.dotsRow} aria-hidden="true">
          <div className={styles.dot + (!back ? " " + styles.dotActive : "")} />
          <div className={styles.dot + (back ? " " + styles.dotActive : "")} />
        </div>
        {!card.credential.valid && (
          <p role="status" className={styles.availability}>
            {reason(card.credential.reasonCode, card.credential.validityKind)}
          </p>
        )}
        {profile.data && (
          <section className={"information-panel " + styles.details}>
            <h2>Funções</h2>
            <ul>
              {profile.data.assignments.map((item) => (
                <li key={item.id}>
                  {item.title} · {assignmentStatus[item.effectiveStatus]}
                  {item.startsOn && " · Início: " + civilDate(item.startsOn)}
                  {item.validUntil && " · Até: " + civilDate(item.validUntil)}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

export function QrScreen() {
  const navigate = useNavigate();
  const result = useResource(getCard);
  const card = result.data;
  const url = card && !result.error && verificationUrl(card.verificationUrl);
  return (
    <main className={qr.container}>
      <div className={qr.appWrapper}>
        <header className={qr.redHeader}>
          <button
            className={qr.backButton}
            aria-label="Voltar ao menu"
            onClick={() => navigate("/")}
          >
            <ArrowLeft size={24} color="white" strokeWidth={3} />
          </button>
          <img
            src={logoFatecBranco}
            className={qr.logoTop}
            alt="Fatec Itaquera"
          />
        </header>
        <div className={qr.contentWrapper}>
          <div className={qr.cardContainer}>
            <InternetWatcher />
            <h1 className={qr.mainTitle}>Validação da Carteirinha</h1>
            <Status {...result} />
            {card && (
              <>
                <div className={qr.qrViewportContainer}>
                  <div className={qr.qrCornerTopLeft} />
                  <div className={qr.qrCornerTopRight} />
                  <div className={qr.qrCornerBottomLeft} />
                  <div className={qr.qrCornerBottomRight} />
                  <div className={qr.qrWrapper}>
                    {card.credential.valid && url ? (
                      <QRCodeSVG
                        value={url}
                        size={256}
                        style={{ width: "100%", height: "100%" }}
                        marginSize={4}
                        title="QR Code da carteirinha"
                      />
                    ) : (
                      <div className={qr.qrBlocked}>
                        <AlertCircle size={30} />
                        {card.credential.valid
                          ? "Endereço de validação indisponível."
                          : reason(
                              card.credential.reasonCode,
                              card.credential.validityKind,
                            )}
                      </div>
                    )}
                  </div>
                </div>
                {card.credential.valid && url && (
                  <>
                    <div className={qr.infoInstructionRow}>
                      <QrCode aria-hidden="true" className={qr.scanIcon} />
                      <p className={qr.instructionText}>
                        Leia o QR Code para validar sua carteirinha digital.
                      </p>
                    </div>
                    <a href={url}>Abrir página de validação</a>
                  </>
                )}
              </>
            )}
          </div>
        </div>
        <footer className={qr.footerLogos}>
          <img
            src={logoCpsBranco}
            alt="Centro Paula Souza"
            className={qr.footerLogoImg}
          />
        </footer>
      </div>
    </main>
  );
}

export function VerificationScreen() {
  const { qrcode = "" } = useParams();
  const load = useCallback(
    (signal: AbortSignal) => verifyCard(qrcode, signal),
    [qrcode],
  );
  const result = useResource(load);
  const credential = result.data;
  const image = usePhotoUrl(
    credential?.valid ? credential.photoUrl : null,
    false,
  );
  return (
    <PageLayout
      title="Validação da carteirinha"
      subtitle="Consulta pública da identificação funcional."
      backTo="/login"
      backLabel="Acessar Carteirinha Digital"
      brand={<img src={logoFatecBranco} alt="Fatec Itaquera" />}
      narrow
      roundedHeader
    >
      <Status {...result} />
      {credential && (
        <>
          <section className={validation.card}>
            <h2 className={validation.cardHeaderTitle}>Funcionário</h2>
            {credential.valid ? (
              <>
                <div className={validation.studentInfoSection}>
                  {image && (
                    <img
                      className={validation.avatar}
                      src={image}
                      alt="Foto da carteirinha"
                    />
                  )}
                  <div className={validation.studentDetails}>
                    <p className={validation.studentName}>
                      {credential.displayName}
                    </p>
                    {credential.activeAssignments.map((item, index) => (
                      <p key={index}>{item.title}</p>
                    ))}
                  </div>
                </div>
                <p className={validation.badgeWrapper}>
                  Carteirinha válida · Validade{" "}
                  {validity(credential.validityKind, credential.validUntil)}
                </p>
              </>
            ) : (
              <p role="status">
                Carteirinha inválida. {reason(credential.reasonCode)}
              </p>
            )}
          </section>
          <p className={validation.timestamp}>
            Verificado em{" "}
            {new Date(credential.checkedAt).toLocaleString("pt-BR", {
              timeZone: "America/Sao_Paulo",
            })}
          </p>
        </>
      )}
      <footer className={validation.redFooter}>
        <img
          src={logoCpsBranco}
          className={validation.govLogo}
          alt="Centro Paula Souza"
        />
      </footer>
    </PageLayout>
  );
}
