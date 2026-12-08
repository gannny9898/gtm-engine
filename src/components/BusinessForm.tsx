
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { emptyBusinessInput } from "../types/business";
import type { BusinessInput } from "../types/business";
import Button from "./ui/Button";
import Icon from "./ui/Icon";
import type { IconName } from "./ui/Icon";

interface BusinessFormProps {
  isSubmitting: boolean;
  onSubmit: (input: BusinessInput) => void;
}

function FormSection({
  icon,
  title,
  description,
  children,
}: {
  icon: IconName;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="form-section">
      <legend className="sr-only">{title}</legend>
      <div className="form-section-intro">
        <span className="card-icon">
          <Icon name={icon} />
        </span>
        <div>
          <h3 className="form-section-title">{title}</h3>
          <p className="form-section-description">{description}</p>
        </div>
      </div>
      <div className="form-grid">{children}</div>
    </fieldset>
  );
}

function BusinessForm({ isSubmitting, onSubmit }: BusinessFormProps) {
  const [form, setForm] = useState<BusinessInput>(emptyBusinessInput);

  // Updates one field, e.g. updateField("problem", "...")
  function updateField(field: keyof BusinessInput, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <form className="card business-form" onSubmit={handleSubmit}>
      <FormSection
        icon="building"
        title="Basic Information"
        description="Who you are and where people can learn more."
      >
        <div className="field">
          <label htmlFor="businessName">Business Name <span className="required">*</span></label>
          <input
            id="businessName"
            required
            value={form.businessName}
            onChange={(e) => updateField("businessName", e.target.value)}
            placeholder="Enter business name"
          />
        </div>

        <div className="field">
          <label htmlFor="businessType">Business Type</label>
          <select
            id="businessType"
            value={form.businessType}
            onChange={(e) => updateField("businessType", e.target.value)}
          >
            <option value="product">Product</option>
            <option value="service">Service</option>
            <option value="both">Both</option>
          </select>
        </div>

        <div className="field field-full">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            value={form.website}
            onChange={(e) => updateField("website", e.target.value)}
            placeholder="https://example.com"
          />
        </div>
      </FormSection>

      <FormSection
        icon="lightbulb"
        title="Problem and Solution"
        description="The pain you remove and how you remove it."
      >
        <div className="field field-full">
          <label htmlFor="problem">What problem does your business solve? <span className="required">*</span></label>
          <textarea
            id="problem"
            required
            value={form.problem}
            onChange={(e) => updateField("problem", e.target.value)}
            placeholder="Describe the problem..."
          />
        </div>

        <div className="field field-full">
          <label htmlFor="solution">How does your business solve it? <span className="required">*</span></label>
          <textarea
            id="solution"
            required
            value={form.solution}
            onChange={(e) => updateField("solution", e.target.value)}
            placeholder="Describe your solution..."
          />
        </div>
      </FormSection>

      <FormSection
        icon="globe"
        title="Target Market"
        description="Where you sell and to which kinds of organisations."
      >
        <div className="field">
          <label htmlFor="targetGeography">Target Geography <span className="required">*</span></label>
          <input
            id="targetGeography"
            required
            value={form.targetGeography}
            onChange={(e) => updateField("targetGeography", e.target.value)}
            placeholder="India, USA, Europe..."
          />
        </div>

        <div className="field">
          <label htmlFor="businessModel">Business Model</label>
          <select
            id="businessModel"
            value={form.businessModel}
            onChange={(e) => updateField("businessModel", e.target.value)}
          >
            <option value="B2B">B2B</option>
            <option value="B2C">B2C</option>
            <option value="B2B2C">B2B2C</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="field field-full">
          <label htmlFor="industries">Industries You Serve</label>
          <input
            id="industries"
            value={form.industries}
            onChange={(e) => updateField("industries", e.target.value)}
            placeholder="Healthcare, Finance, Technology..."
          />
          <p className="field-hint">Separate multiple industries with commas.</p>
        </div>
      </FormSection>

      <FormSection
        icon="briefcase"
        title="Pricing and Customers"
        description="Optional, but it makes the analysis more specific."
      >
        <div className="field field-full">
          <label htmlFor="averageDealSize">Average Deal Size / ACV</label>
          <input
            id="averageDealSize"
            value={form.averageDealSize}
            onChange={(e) => updateField("averageDealSize", e.target.value)}
            placeholder="e.g. ₹2 lakh per year"
          />
        </div>

        <div className="field">
          <label htmlFor="existingCustomers">Existing Customers</label>
          <textarea
            id="existingCustomers"
            value={form.existingCustomers}
            onChange={(e) => updateField("existingCustomers", e.target.value)}
            placeholder="Describe your customers..."
          />
        </div>

        <div className="field">
          <label htmlFor="competitors">Competitors</label>
          <textarea
            id="competitors"
            value={form.competitors}
            onChange={(e) => updateField("competitors", e.target.value)}
            placeholder="List your competitors..."
          />
        </div>
      </FormSection>

      <div className="form-footer">
        <p className="text-muted">
          <span className="required">*</span> Required. Analysis runs server-side; your data is
          private to this workspace.
        </p>
        <Button type="submit" variant="primary" icon="sparkles" isLoading={isSubmitting}>
          {isSubmitting ? "Analysing..." : "Analyse My Business"}
        </Button>
      </div>
    </form>
  );
}

export default BusinessForm;
