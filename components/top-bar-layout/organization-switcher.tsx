import React, { useRef, useState } from "react";
import { ArrowRight, Check, ChevronsUpDown, Plus, Pencil, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { UserCompany } from "@/types/pages/organisation";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import CreateUpdateOrganisationModal from "@/components/organisation/create-update-organisation/create-update-organisation-modal";

type Props = {
  companies: UserCompany[];
  selectedCompanyUuid?: string;
  onSelect: (companyUuid: string) => void;
  onCreate: (companyName: string, description?: string) => string;
  onRename: (
    companyUuid: string,
    companyName: string,
    description?: string
  ) => void;
  className?: string;
};

const toolName = (tool?: string) =>
  tool === "tally" ? "Tally" : tool === "zoho" ? "Zoho Books" : tool || "";

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

export default function OrganisationSwitcher({
  companies,
  selectedCompanyUuid,
  onSelect,
  onCreate,
  onRename,
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // cmdk always marks its first item; show that only once the user types or uses the arrows.
  const [keyed, setKeyed] = useState(false);
  const [editing, setEditing] = useState<UserCompany | "new" | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const selected = companies.find(
    (company) => company.companyUuid === selectedCompanyUuid
  );
  const name = selected?.companyName || "Select organisation";
  const ordered = companies
    .filter((company) => company.companyUuid !== selectedCompanyUuid)
    .sort((a, b) => a.companyName.localeCompare(b.companyName));
  const editCompany = editing && editing !== "new" ? editing : null;
  // The drawer stays open behind the rename/create dialog (10 Nov 2026):
  // finishing or cancelling lands back in the drawer, which now shows the new
  // name or the new organisation as Current. Radix stacks the two layers, so
  // clicks and Escape in the dialog never reach the drawer.
  const launchEditor = (company: UserCompany | "new") => {
    setSearch("");
    setEditing(company);
  };

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          setSearch("");
          setKeyed(false);
        }}
      >
        <SheetTrigger asChild>
          <button
            ref={triggerRef}
            type="button"
            aria-label={`Organisation: ${name}. Switch organisation`}
            title={name}
            className={cn(
              "group flex h-control min-w-0 items-center gap-2 rounded-sm border border-pi-line-2 bg-background pl-1 pr-2 text-left shadow-contact transition-[background-color,border-color] duration-150 hover:border-pi-line-strong hover:bg-pi-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand focus-visible:ring-offset-2 data-[state=open]:border-pi-line-strong data-[state=open]:bg-pi-fill",
              className
            )}
          >
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-xs bg-pi-fill-2 text-caption font-semibold text-pi-ink"
            >
              {initials(name)}
            </span>
            <span className="hidden min-w-0 flex-1 truncate text-small font-medium text-pi-ink sm:block">
              {name}
            </span>
            <ChevronsUpDown
              aria-hidden="true"
              className="size-3.5 shrink-0 text-pi-faint"
            />
          </button>
        </SheetTrigger>
        <SheetContent
          side="right"
          aria-label="Switch organisation"
          className="org-sheet flex h-[100dvh] w-full max-w-[400px] flex-col gap-0 overflow-hidden border-pi-line-2 bg-background p-0 sm:max-w-[400px]"
          // Open straight into the search, so typing a name or GSTIN filters at once.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchRef.current?.focus();
          }}
          // While the dialog is up, nothing outside it dismisses the drawer.
          onInteractOutside={(event) => {
            if (editing) event.preventDefault();
          }}
          onEscapeKeyDown={(event) => {
            if (editing) event.preventDefault();
          }}
        >
          {/* Head (11 Nov 2026): the title, the close, and the search under
              them. The search leads because the sheet opens into it. */}
          <div className="flex items-center justify-between gap-4 px-5 pt-5">
            <SheetTitle className="text-h3 text-pi-ink">Organisations</SheetTitle>
            <SheetClose
              aria-label="Close organisation drawer"
              className="-mr-2 grid size-8 shrink-0 place-items-center rounded-sm text-pi-body transition-colors hover:bg-pi-fill hover:text-pi-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-brand"
            >
              <X className="size-4" />
            </SheetClose>
          </div>
          <SheetDescription className="sr-only">
            Everything you see is scoped to one organisation. Pick another to
            switch.
          </SheetDescription>

          {/* You're in: the current organisation as the one card on the
              sheet, with its description in full and its facts below a
              rule, so it reads apart from the list you can switch to. */}
          {selected && (
            <section aria-label="Current organisation" className="org-current">
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="org-avatar org-avatar--current">
                  {initials(selected.companyName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="org-current-kicker">
                    <Check aria-hidden="true" className="size-3.5" />
                    You&apos;re in
                  </p>
                  <p className="org-current-name">{selected.companyName}</p>
                  {selected.industry ? (
                    <p className="org-current-desc">{selected.industry}</p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => launchEditor(selected)}
                      className="org-current-add"
                    >
                      Add a description
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => launchEditor(selected)}
                  aria-label="Edit current organisation"
                  title="Edit"
                  className="org-icon-btn"
                >
                  <Pencil className="size-3.5" />
                </button>
              </div>
              <dl className="org-facts">
                <div>
                  <dt>GST</dt>
                  <dd>
                    {selected.registrationCount ? (
                      <>
                        {selected.registrationCount} registration
                        {selected.registrationCount === 1 ? "" : "s"}
                      </>
                    ) : selected.gstin ? (
                      <span className="fig">{selected.gstin}</span>
                    ) : (
                      "Not registered"
                    )}
                  </dd>
                </div>
                <div>
                  <dt>ERP</dt>
                  <dd>{toolName(selected.thirdPartyTool) || "Not connected"}</dd>
                </div>
              </dl>
            </section>
          )}

          <Command
            className="min-h-0 flex-1 bg-background"
            data-keyed={keyed || search ? "" : undefined}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") setKeyed(true);
            }}
          >
            <CommandInput
              ref={searchRef}
              aria-label="Search organisations"
              placeholder="Search by name or GSTIN"
              value={search}
              onValueChange={setSearch}
              wrapperClassName="org-search mx-5 mt-5 h-control rounded-sm border border-pi-line-2 bg-background px-3 transition-colors focus-within:border-pi-brand focus-within:shadow-focus"
              className="h-full rounded-none border-0 bg-transparent p-0 text-small shadow-none focus:ring-0"
            />
            <CommandList className="max-h-none flex-1 overflow-y-auto px-3 pb-4">
              <CommandEmpty className="px-3 py-8 text-center text-small text-pi-body">
                {ordered.length
                  ? "No organisation matches. Try a name or GSTIN."
                  : "No other organisations yet."}
              </CommandEmpty>
              {ordered.length ? (
                <CommandGroup
                  heading={
                    <span className="flex items-center justify-between">
                      <span>Switch to</span>
                      <span className="fig">{ordered.length}</span>
                    </span>
                  }
                  className="org-group p-0"
                >
                  {ordered.map((company) => (
                    <CommandItem
                      key={company.companyUuid}
                      value={company.companyUuid}
                      keywords={[
                        company.companyName,
                        company.gstin || "",
                        company.registrationState || "",
                        company.industry || "",
                      ]}
                      onSelect={() => {
                        onSelect(company.companyUuid);
                        setOpen(false);
                        setSearch("");
                      }}
                      className="org-row cursor-pointer"
                    >
                      <span aria-hidden="true" className="org-avatar">
                        {initials(company.companyName)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="org-name">{company.companyName}</span>
                        <span className="org-meta">
                          {company.industry || "No description"}
                        </span>
                        <span className="org-sub">
                          <span className="fig">{company.gstin || "No GSTIN"}</span>
                          {toolName(company.thirdPartyTool) ? (
                            <> · {toolName(company.thirdPartyTool)}</>
                          ) : null}
                        </span>
                      </span>
                      <span className="org-switch" aria-hidden="true">
                        Switch
                        <ArrowRight className="size-3.5" />
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null}
            </CommandList>
          </Command>

          <div className="border-t border-pi-line px-5 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => launchEditor("new")}
              className="w-full justify-center gap-2"
            >
              <Plus className="size-4" />
              Create organisation
            </Button>
          </div>
        </SheetContent>
      </Sheet>
      {editing && (
        <CreateUpdateOrganisationModal
          isOpen
          setIsOpen={(value) => {
            if (!value) {
              setEditing(null);
              // Back in the drawer: focus the search, ready for the next step.
              requestAnimationFrame(() => searchRef.current?.focus());
            }
          }}
          company={editCompany}
          existingNames={companies
            .filter(
              (company) => company.companyUuid !== editCompany?.companyUuid
            )
            .map((company) => company.companyName)}
          onSave={(companyName, description) => {
            if (editCompany) {
              onRename(editCompany.companyUuid, companyName, description);
              return editCompany.companyUuid;
            }
            return onCreate(companyName, description);
          }}
        />
      )}
    </>
  );
}
