
import { useState } from "react";
import { Plus, Minus } from "lucide-react";

import SectionHeading from "./SectionHeading";

import {
  faqs,
} from "../constants/homeContent.js";

export default function FAQSection() {
  const [openIndex, setOpenIndex] =
    useState(null);

  return (
    <section className="page-container py-12 lg:py-16">

      <SectionHeading
        eyebrow="Need more information?"
        title="Frequently asked questions"
        description="Find answers to common questions about custom printing and personalised products."
        centered
      />

      <div className="mx-auto max-w-3xl space-y-3">

        {faqs.map((item, index) => {

          const isOpen =
            openIndex === index;

          return (

            <div
              key={item.question}
              className="overflow-hidden rounded-xl border border-line bg-white"
            >

              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${index}`}
                onClick={() =>
                  setOpenIndex(
                    isOpen ? null : index
                  )
                }
                className="flex w-full items-center justify-between gap-4 p-5 text-left font-medium text-primary"
              >

                {item.question}

                {isOpen ? (
                  <Minus
                    size={18}
                    className="shrink-0"
                  />
                ) : (
                  <Plus
                    size={18}
                    className="shrink-0"
                  />
                )}

              </button>

              <div
                id={`faq-answer-${index}`}
                hidden={!isOpen}
                className="px-5 pb-5 text-sm leading-7 text-muted"
              >
                {item.answer}
              </div>

            </div>

          );

        })}

      </div>

    </section>
  );
}
