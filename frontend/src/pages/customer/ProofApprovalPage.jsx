import { useState } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  FileCheck,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import ProofPreview from
  "../../components/proofs/ProofPreview";

import ProofVersionHistory from
  "../../components/proofs/ProofVersionHistory";

import ProofReviewForm from
  "../../components/proofs/ProofReviewForm";

import useAccountData from
  "../../hooks/useAccountData";

import {
  getItemProofs,
  normalizeProofs,
} from "../../services/proof.service";

export default function ProofApprovalPage() {
  const { orderItemId } = useParams();

  const [selectedId, setSelectedId] =
    useState(null);

  const [notice, setNotice] = useState("");

  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(
    () => getItemProofs(orderItemId),
    [orderItemId]
  );

  const proofs = normalizeProofs(data);

  const latestProof = proofs[0];

  const selectedProof =
    proofs.find(
      (proof) => proof.id === selectedId
    ) || latestProof;

  function handleReviewed(result, mode) {
    if (mode === "approve") {
      setNotice(
        result?.allProofsApproved
          ? "Artwork approved. All required proofs have been approved."
          : "Your artwork approval has been recorded."
      );
    } else {
      setNotice(
        "Your change request has been submitted."
      );
    }

    reload();
  }

  return (
    <div className="space-y-6">

      <Link
        to="/account/orders"
        className="inline-flex items-center
          gap-2 text-sm font-medium text-accent"
      >
        <ArrowLeft size={17} />
        Back to orders
      </Link>

      <div className="flex flex-wrap
        items-start justify-between gap-4">

        <div>
          <h1 className="text-3xl
            font-bold text-primary">

            Artwork proof approval
          </h1>

          <p className="mt-2 text-muted">
            Review and approve your artwork
            before production.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={loading}
          onClick={reload}
        >
          <RefreshCw size={17} />
          Refresh proofs
        </Button>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-3
            rounded-lg bg-accent-light
            p-4 text-accent"
        >
          <CheckCircle2
            size={20}
            className="shrink-0"
          />

          <p className="text-sm">{notice}</p>
        </div>
      )}

      {loading ? (
        <Loader message="Loading artwork proofs..." />
      ) : error ? (
        <div className="rounded-xl
          border border-line bg-white p-6">

          <AlertCircle
            size={30}
            className="text-danger"
          />

          <p className="mt-3 text-danger">
            {error}
          </p>

          <Button
            className="mt-4"
            variant="outline"
            onClick={reload}
          >
            Try again
          </Button>
        </div>
      ) : !selectedProof ? (
        <div className="rounded-xl
          border border-line bg-white
          p-12 text-center">

          <div className="mx-auto flex
            h-20 w-20 items-center
            justify-center rounded-full
            bg-primary-light">

            <FileCheck
              size={36}
              className="text-primary"
            />
          </div>

          <h2 className="mt-5 text-xl
            font-semibold text-primary">

            Your artwork proof is not ready yet
          </h2>

          <p className="mx-auto mt-3
            max-w-md text-sm text-muted">

            Once our artwork team publishes
            your digital proof, it will appear
            here for your review.
          </p>

          <Button
            className="mt-5"
            variant="outline"
            onClick={reload}
          >
            Check for updates
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1
            items-start gap-5
            xl:grid-cols-[minmax(0,1fr)_340px]">

            <ProofPreview
              key={selectedProof.id}
              proof={selectedProof}
            />

            <ProofReviewForm
              key={selectedProof.id}
              proof={selectedProof}
              isLatest={
                selectedProof.id === latestProof.id
              }
              onReviewed={handleReviewed}
            />
          </div>

          <ProofVersionHistory
            proofs={proofs}
            selectedId={selectedProof.id}
            onSelect={(id) => {
              setSelectedId(id);
              setNotice("");
            }}
          />
        </>
      )}
    </div>
  );
}