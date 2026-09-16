import ExternalResourcesPage from "@/components/home/ExternalResourcesPage";

export default function Page() {
  return (
    <ExternalResourcesPage
      title="Σχολικά Βιβλία"
      resources={[
        {
          label: "Ψηφιακή Βιβλιοθήκη Σχολικών Βιβλίων",
          href: "https://ebooks.edu.gr/ebooks/v2/allcourseshtml.jsp",
          description: "Η επίσημη ψηφιακή βιβλιοθήκη σχολικών βιβλίων του Υπουργείου Παιδείας.",
        },
      ]}
    />
  );
}
