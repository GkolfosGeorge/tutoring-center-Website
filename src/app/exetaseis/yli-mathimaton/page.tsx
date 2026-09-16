import ExternalResourcesPage from "@/components/home/ExternalResourcesPage";

export default function Page() {
  return (
    <ExternalResourcesPage
      title="Ύλη Μαθημάτων"
      resources={[
        {
          label: "Πανελλαδικές Εξετάσεις (Γ' Λυκείου)",
          href: "https://www.minedu.gov.gr/protovathmia-defterovathmia/mousika-sxoleia-eisagogi-mathiton-mathitrion/70350-07-07-26-kathorismos-exetasteas-yles-gia-to-etos-2027-gia-ta-mathemata-pou-exetazontai-panelladika-gia-ten-eisagoge-sten-tritobathmia-ekpaideuse-apophoiton-g-taxes-emeresiou-genikou-lykeiou-kai-g-taxes-esperinou-genikou-lykeiou-2",
          description:
            "Η επίσημη εξεταστέα ύλη για την εισαγωγή στην Τριτοβάθμια Εκπαίδευση (Γ' Λυκείου), όπως ανακοινώνεται ετησίως από το Υπουργείο Παιδείας.",
        },
        {
          label: "Προαγωγικές & Απολυτήριες Εξετάσεις (Α', Β', Γ' Λυκείου)",
          href: "https://www.minedu.gov.gr/site/70567-29-07-26-kathorismos-exetasteas-yles-gia-ta-mathemata-ton-a-b-kai-g-taxeon-genikou-lykeiou-pou-exetazontai-graptos-stis-proagogikes-kai-apolyteries-exetaseis-gia-to-sch-etos-2026-2027",
          description:
            "Η επίσημη εξεταστέα ύλη για τις προαγωγικές και απολυτήριες εξετάσεις όλων των τάξεων του Γενικού Λυκείου, όπως ανακοινώνεται ετησίως από το Υπουργείο Παιδείας.",
        },
      ]}
    />
  );
}
