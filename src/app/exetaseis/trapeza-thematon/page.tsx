import ExternalResourcesPage from "@/components/home/ExternalResourcesPage";

export default function Page() {
  return (
    <ExternalResourcesPage
      title="Τράπεζα Θεμάτων"
      resources={[
        {
          label: "Τράπεζα Θεμάτων Διαβαθμισμένης Δυσκολίας",
          href: "https://trapeza.iep.edu.gr/",
          description:
            "Η επίσημη Τράπεζα Θεμάτων Διαβαθμισμένης Δυσκολίας του Ινστιτούτου Εκπαιδευτικής Πολιτικής (ΙΕΠ).",
        },
      ]}
    />
  );
}
