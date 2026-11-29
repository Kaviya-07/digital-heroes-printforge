
import { Construction } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Card from "../components/common/Card";
import EmptyState from "../components/common/EmptyState";

export default function PlaceholderPage({
  title = "PrintForge",
  description = "This module is currently under development.",
}) {
  return (
    <div className="page-container py-8">

      <PageHeader
        title={title}
        description={description}
      />

      <Card>

        <EmptyState
          icon={Construction}
          title={`${title} module`}
          description="The application layout and navigation are ready. This page will be implemented in the upcoming development steps."
        />

      </Card>

    </div>
  );
}
