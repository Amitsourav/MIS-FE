"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Download, FileSpreadsheet, Loader2, UserPlus, XCircle, Copy } from "lucide-react";
import { toast } from "sonner";
import { useAddLeads, useMe, useUploadLeads } from "@/lib/queries";
import { errorMessage } from "@/lib/api";
import type { LeadIn, LeadsAddOut } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** "Add students" on the Leads page, for partners an admin has allowed to.
 * One student by form, or many from a CSV / Excel sheet. */
export function AddLeadsButton() {
  const me = useMe();
  const [open, setOpen] = useState(false);
  if (me.data?.role !== "provider" || !me.data.can_upload_leads) return null;
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <UserPlus className="h-4 w-4" />
        Add students
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add students</DialogTitle>
            <DialogDescription>
              They go straight to our team, who will call them. You&apos;ll see them in your
              Leads list.
            </DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="form">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="form">One student</TabsTrigger>
              <TabsTrigger value="sheet">Upload a sheet</TabsTrigger>
            </TabsList>
            <TabsContent value="form" className="pt-3">
              <OneStudent av={me.data.brand === "av"} />
            </TabsContent>
            <TabsContent value="sheet" className="pt-3">
              <Sheet />
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}

const EMPTY: LeadIn = { full_name: "", phone: "" };

function OneStudent({ av }: { av: boolean }) {
  const [v, setV] = useState<LeadIn>(EMPTY);
  const add = useAddLeads();
  const set = (k: keyof LeadIn) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV((p) => ({ ...p, [k]: e.target.value }));
  const money: keyof LeadIn = av ? "budget" : "loan_amount";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    add.mutate([v], {
      onSuccess: (out) => {
        const row = out.rows[0];
        if (row?.status === "created") {
          toast.success(`${row.full_name} added.`);
          setV(EMPTY);
        } else {
          toast.error(row?.detail || "Couldn't add this student.");
        }
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="full_name" label="Name *" value={v.full_name} onChange={set("full_name")} required />
        <Field id="phone" label="Mobile *" value={v.phone} onChange={set("phone")} required
          inputMode="tel" placeholder="10-digit mobile" />
        <Field id="email" label="Email" value={v.email ?? ""} onChange={set("email")} type="email" />
        <Field id="city" label="City" value={v.city ?? ""} onChange={set("city")} />
        <Field id="target_degree" label="Course" value={v.target_degree ?? ""} onChange={set("target_degree")}
          placeholder="e.g. MS Computer Science" />
        <Field id="preferred_countries" label="Country" value={v.preferred_countries ?? ""}
          onChange={set("preferred_countries")} placeholder="e.g. Germany, Canada" />
        <Field id="target_intake" label="Intake" value={v.target_intake ?? ""} onChange={set("target_intake")}
          placeholder="e.g. Sep 2027" />
        <Field id={money} label={av ? "Budget" : "Loan amount"} value={(v[money] as string) ?? ""}
          onChange={set(money)} placeholder="e.g. 25 lakh" />
      </div>
      <Field id="notes" label="Notes" value={v.notes ?? ""} onChange={set("notes")}
        placeholder="Anything our team should know" />
      <div className="flex justify-end">
        <Button type="submit" disabled={add.isPending || !v.full_name.trim() || !v.phone.trim()}>
          {add.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Add student
        </Button>
      </div>
    </form>
  );
}

function Field({
  id, label, ...rest
}: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...rest} />
    </div>
  );
}

function Sheet() {
  const upload = useUploadLeads();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<LeadsAddOut | null>(null);

  function send() {
    if (!file) return;
    setResult(null);
    upload.mutate(file, {
      onSuccess: (out) => {
        setResult(out);
        setFile(null);
        if (input.current) input.current.value = "";
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-dashed p-4 text-sm">
        <p>
          A <b>.csv</b> or <b>.xlsx</b> file with a header row. <b>Name</b> and <b>Phone</b> are
          needed; Email, City, Course, Country, Intake, Loan amount / Budget and Notes are
          optional. Up to 500 students per file.
        </p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download, not a page */}
        <a href="/api/provider/leads/template" className="mt-2 inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline">
          <Download className="h-4 w-4" />
          Download the template
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={input}
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <Button variant="outline" onClick={() => input.current?.click()} disabled={upload.isPending}>
          <FileSpreadsheet className="h-4 w-4" />
          {file ? "Change file" : "Choose file"}
        </Button>
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
          {file ? file.name : "No file chosen"}
        </span>
        <Button onClick={send} disabled={!file || upload.isPending}>
          {upload.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {upload.isPending ? "Adding…" : "Upload"}
        </Button>
      </div>
      {result && <Result out={result} />}
    </div>
  );
}

function Result({ out }: { out: LeadsAddOut }) {
  const problems = out.rows.filter((r) => r.status !== "created");
  function copy() {
    const text = problems
      .map((r) => `Row ${r.line}\t${r.full_name ?? ""}\t${r.phone ?? ""}\t${r.detail ?? ""}`)
      .join("\n");
    navigator.clipboard.writeText(text).then(() => toast.success("Copied"));
  }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        <Count n={out.created} label="Added" className="text-emerald-700 dark:text-emerald-400" />
        <Count n={out.duplicates} label="Already with us" className="text-amber-700 dark:text-amber-400" />
        <Count n={out.errors} label="Need fixing" className="text-red-700 dark:text-red-400" />
      </div>
      {problems.length > 0 && (
        <div className="rounded-md border">
          <div className="flex items-center justify-between border-b px-3 py-2">
            <p className="text-sm font-medium">Not added</p>
            <Button variant="ghost" size="sm" onClick={copy}>
              <Copy className="h-4 w-4" />
              Copy list
            </Button>
          </div>
          <ul className="max-h-60 divide-y overflow-y-auto text-sm">
            {problems.map((r) => (
              <li key={r.line} className="flex items-start gap-2 px-3 py-2">
                <XCircle className={cn("mt-0.5 h-4 w-4 shrink-0",
                  r.status === "duplicate" ? "text-amber-600" : "text-red-600")} />
                <span className="min-w-0">
                  <span className="text-muted-foreground">Row {r.line}</span>
                  {r.full_name && <> · {r.full_name}</>}
                  <span className="block text-muted-foreground">{r.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {problems.length === 0 && (
        <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          Every student was added.
        </p>
      )}
    </div>
  );
}

function Count({ n, label, className }: { n: number; label: string; className?: string }) {
  return (
    <div className="rounded-md border p-2">
      <p className={cn("text-xl font-semibold tabular-nums", className)}>{n}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
