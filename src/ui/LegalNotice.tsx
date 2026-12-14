const operator = {
  name: "Jana Reuter",
  address: "Meidericher Str. 6-8\n47058 Duisburg\nDeutschland",
  email: "appstore.jana@gmail.com",
};

const repository = "https://github.com/Starfire8445/FunkPlan-BOS";
const githubPrivacy =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

function OperatorDetails() {
  return (
    <address>
      <strong>{operator.name}</strong>
      <br />
      {operator.address}
      <br />
      <a href={`mailto:${operator.email}`}>{operator.email}</a>
    </address>
  );
}

function ProjectSources() {
  return (
    <>
      <h3>Fachliche Quellen</h3>
      <ul>
        <li>
          Die taktischen Zeichen beruhen auf den Empfehlungen des BBK. Angaben
          zur Publikation und zur Weitergabe stehen in den{" "}
          <a
            href={import.meta.env.BASE_URL + "symbol-sources.txt"}
            target="_blank"
            rel="noreferrer"
          >
            Quellen und Nutzungsbedingungen
          </a>
          .
        </li>
        <li>
          Die Gestaltung der Digitalfunk-Rufgruppenkarten orientiert sich an den
          ausfüllbaren Rufgruppenkarten des Instituts der Feuerwehr NRW.{" "}
          <a
            href="https://www.idf.nrw.de/kompetenzzentren/digitalfunk/digitalfunk_bos/eingebundene_dokumente/2024-01-31_2_bersicht_ausbildungsmaterial_digitalfunk_lernkompass_jan2024.pdf#page=2"
            target="_blank"
            rel="noreferrer"
          >
            IdF NRW · Ausbildungsmaterial Digitalfunk
          </a>
        </li>
      </ul>
      <p>
        <a
          href={import.meta.env.BASE_URL + "third-party-notices.txt"}
          target="_blank"
          rel="noreferrer"
        >
          Drittanbieter-Lizenzhinweise
        </a>
        {" · "}
        <a href={repository} target="_blank" rel="noreferrer">
          FEplan auf GitHub
        </a>
      </p>
    </>
  );
}

export function Imprint() {
  return (
    <>
      <h3>Anbieterin von FEplan</h3>
      <OperatorDetails />
      <ProjectSources />
    </>
  );
}

export function PrivacyNotice() {
  return (
    <>
      <h3>Verantwortlich für das Angebot</h3>
      <OperatorDetails />
      <h3>Aufruf der Website</h3>
      <p>
        FEplan wird über GitHub Pages bereitgestellt. Beim Aufruf und beim
        Prüfen auf Aktualisierungen empfängt GitHub technische Zugriffsdaten.
        GitHub protokolliert die IP-Adresse für Sicherheitszwecke. Die
        Bereitstellung und Absicherung der Website dienen dem berechtigten
        Interesse am Betrieb des Angebots gemäß Art. 6 Abs. 1 lit. f DSGVO.
      </p>
      <p>
        GitHub kann Daten auch in den USA verarbeiten. GitHub erläutert seine
        Speicherfristen, Kriterien und Garantien bei internationalen
        Übermittlungen in seiner Datenschutzerklärung.{" "}
        <a href={githubPrivacy} target="_blank" rel="noreferrer">
          Datenschutzerklärung von GitHub
        </a>
        {" · "}
        <a
          href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection"
          target="_blank"
          rel="noreferrer"
        >
          Datenerhebung bei GitHub Pages
        </a>
      </p>
      <h3>Projekte und lokale Speicherung</h3>
      <p>
        FEplan verarbeitet Planungen, eingegebene Kontakte und importierte
        Dateien im Browser. Die letzte Sitzung, Vorlagen, Vorgaben, Favoriten,
        eigene Zeichen und Rufgruppen bleiben im lokalen Browser-Speicher
        (IndexedDB) verfügbar, bis du sie ersetzt oder löschst. Die App sendet
        diese Daten nicht an den Anbieter oder GitHub. Downloads entstehen
        ebenfalls lokal.
      </p>
      <p>
        Der Offline-Speicher hält die Anwendungsdateien im Browser vor. FEplan
        verwendet den Browser-Speicher für die Bearbeitung, Wiederherstellung
        und Offline-Nutzung. Die App verwendet keine Analyse- oder Werbedienste
        und keine Cookies. Über „Lokale Daten löschen“ entfernst du die lokal
        gespeicherten Planungsdaten. Den Offline-Speicher kannst du über die
        Website-Daten des Browsers entfernen. Exportierte Dateien verwaltest du
        auf deinem Gerät.
      </p>
      <h3>Kontakt per E-Mail</h3>
      <p>
        Bei einer Anfrage per E-Mail werden deine Absenderadresse und der Inhalt
        zur Bearbeitung der Anfrage verarbeitet. Rechtsgrundlage ist das
        berechtigte Interesse an der Beantwortung gemäß Art. 6 Abs. 1 lit. f
        DSGVO. Die Daten werden nach Abschluss der Bearbeitung gelöscht, soweit
        keine Aufbewahrungspflichten bestehen oder sie zur Geltendmachung oder
        Abwehr von Ansprüchen erforderlich sind.
      </p>
      <h3>Deine Rechte</h3>
      <p>
        Nach Maßgabe der DSGVO kannst du Auskunft, Berichtigung, Löschung,
        Einschränkung der Verarbeitung und Datenübertragbarkeit verlangen. Einer
        Verarbeitung auf Grundlage berechtigter Interessen kannst du aus Gründen
        deiner besonderen Situation widersprechen. Du kannst dich außerdem bei
        einer Datenschutzaufsichtsbehörde beschweren.
      </p>
    </>
  );
}
