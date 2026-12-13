"use client";

import { useEffect, useState } from "react";
import { AxiosError } from "axios";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Key,
  Shield,
  Webhook,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PicknDropCredential {
  id: number;
  email: string | null;
  password: string | null;
  client_key: string | null;
  client_secret: string | null;
  created_at: string;
  updated_at: string;
  franchise: number | null;
}

interface PicknDropFormData {
  client_key: string;
  client_secret: string;
}

type PicknDropFetchResponse = PicknDropCredential[];

type PicknDropSaveResponse = {
  message?: string;
  error?: string;
} & Partial<PicknDropCredential>;

interface CreateWebhookResponse {
  status: string;
  message: string;
  data?: {
    status?: string;
    message?: string;
    webhook_name?: string;
  };
}

export default function PicknDropConfigPage() {
  const { user } = useAuth();
  const [data, setData] = useState<PicknDropCredential | null>(null);
  const [formData, setFormData] = useState<PicknDropFormData>({
    client_key: "",
    client_secret: "",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isEnablingWebhook, setIsEnablingWebhook] = useState(false);
  const [webhookResult, setWebhookResult] =
    useState<CreateWebhookResponse | null>(null);
  const [showWebhookGuide, setShowWebhookGuide] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
  const webhookUrl = apiBaseUrl
    ? `${apiBaseUrl}/api/pickndrop/webhook/`
    : "/api/pickndrop/webhook/";
  const webhookSecret = user?.franchise_name
    ? user.franchise_name.trim().toLowerCase().replace(/\s+/g, "-")
    : "";
  const hasCredentials = Boolean(data?.client_key && data?.client_secret);

  const fetchPicknDropStatus = async () => {
    try {
      setIsLoading(true);
      setStatusError(null);
      const response = await api.get<PicknDropFetchResponse>("/api/pickndrop/");
      setData(response.data[0] ?? null);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : "Failed to fetch Pick & Drop credentials"
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPicknDropStatus();
  }, []);

  useEffect(() => {
    if (data) {
      setFormData({
        client_key: data.client_key ?? "",
        client_secret: data.client_secret ?? "",
      });
    }
  }, [data]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);
    setSuccessMessage(null);

    try {
      const payload: PicknDropFormData = {
        client_key: formData.client_key.trim(),
        client_secret: formData.client_secret.trim(),
      };

      const response = await api.post<PicknDropSaveResponse>(
        "/api/pickndrop/",
        payload
      );
      const message =
        response.data.message || "Credentials saved successfully.";
      setSuccessMessage(message);
      await fetchPicknDropStatus();
    } catch (err) {
      if (err instanceof AxiosError && err.response?.data) {
        const errorData = err.response.data as PicknDropSaveResponse;
        setSubmitError(
          errorData.error ||
            errorData.message ||
            "Failed to update Pick & Drop credentials"
        );
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Failed to update Pick & Drop credentials"
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async (text: string, fieldKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldKey);
      toast.success("Copied to clipboard");
      setTimeout(() => {
        setCopiedField((prev) => (prev === fieldKey ? null : prev));
      }, 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleEnableWebhook = async () => {
    setIsEnablingWebhook(true);

    try {
      const response = await api.post<CreateWebhookResponse>(
        "/api/pickndrop/create-webhook/"
      );
      setWebhookResult(response.data);
      toast.success(response.data.message || "Webhook enabled successfully.");
      setShowWebhookGuide(true);
    } catch (err) {
      if (err instanceof AxiosError && err.response?.data) {
        const errData = err.response.data as {
          error?: string;
          message?: string;
          detail?: string;
        };
        const msg =
          errData.error ||
          errData.message ||
          errData.detail ||
          "Failed to enable Pick & Drop webhook";
        toast.error(msg);
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to enable Pick & Drop webhook";
        toast.error(msg);
      }
    } finally {
      setIsEnablingWebhook(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-gray-100 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (statusError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400">Error: {statusError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-2xl font-bold">Pick & Drop Configuration</h1>
          <Button
            type="button"
            onClick={handleEnableWebhook}
            disabled={!hasCredentials || isEnablingWebhook}
            className="gap-2"
          >
            {isEnablingWebhook ? (
              <>
                <div className="w-4 h-4 border-t-2 border-b-2 border-white rounded-full animate-spin" />
                <span>Enabling...</span>
              </>
            ) : (
              <>
                <Webhook className="h-4 w-4" />
                <span>Enable Webhook</span>
              </>
            )}
          </Button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold mb-4">
            Client Credentials Setup
          </h2>

          {successMessage && (
            <div className="mb-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-900/30 dark:text-green-200">
              {successMessage}
            </div>
          )}

          {submitError && (
            <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
              {submitError}
            </div>
          )}

          {!data?.client_key || !data?.client_secret ? (
            <div className="mb-6 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-700 dark:border-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200">
              Provide the client key and secret to enable Pick & Drop
              integrations.
            </div>
          ) : (
            <div className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">
              Pick & Drop credentials are currently configured.
            </div>
          )}

          {data?.client_key || data?.client_secret ? (
            <div className="mb-6 grid gap-4 sm:grid-cols-2">
              {data?.client_key && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm dark:border-gray-700 dark:bg-gray-900">
                  <p className="mb-1 font-medium text-gray-700 dark:text-gray-200">
                    Current Client Key
                  </p>
                  <code className="break-all text-gray-900 dark:text-gray-100">
                    {data.client_key}
                  </code>
                </div>
              )}
              {data?.client_secret && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm dark:border-gray-700 dark:bg-gray-900">
                  <p className="mb-1 font-medium text-gray-700 dark:text-gray-200">
                    Current Client Secret
                  </p>
                  <code className="break-all text-gray-900 dark:text-gray-100">
                    {data.client_secret}
                  </code>
                </div>
              )}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client Key
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  type="text"
                  className="pl-10"
                  placeholder="Enter client key"
                  value={formData.client_key}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      client_key: event.target.value,
                    })
                  }
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client Secret
              </label>
              <div className="relative">
                <Shield className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  type="password"
                  className="pl-10"
                  placeholder="Enter client secret"
                  value={formData.client_secret}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      client_secret: event.target.value,
                    })
                  }
                  required
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-t-2 border-b-2 border-white rounded-full animate-spin" />
                  <span>Saving...</span>
                </div>
              ) : (
                "Save Credentials"
              )}
            </Button>
          </form>
        </div>
      </div>

      {/* Webhook Setup Guide Dialog */}
      <Dialog open={showWebhookGuide} onOpenChange={setShowWebhookGuide}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Webhook className="h-5 w-5 text-emerald-600" />
              Where to Add Pick & Drop Webhook
            </DialogTitle>
            <DialogDescription>
              Follow these steps inside your Pick & Drop dashboard to complete
              the webhook connection.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {webhookResult?.message && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-100">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{webhookResult.message}</span>
                </div>
              </div>
            )}

            <ol className="space-y-3.5">
              {/* Step 1 */}
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  1
                </span>
                <div className="space-y-1 flex-1">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    Open Webhook Settings in Pick & Drop
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    In the left sidebar, go to{" "}
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Apps → Developer Tools → Webhook
                    </span>
                    , or open it directly:
                  </p>
                  <a
                    href="https://pickndropnepal.com/dashboard/apiintegration/webhook"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 hover:underline mt-0.5"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    pickndropnepal.com/dashboard/apiintegration/webhook
                  </a>
                </div>
              </li>

              {/* Step 2 */}
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  2
                </span>
                <div className="space-y-1.5 flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    Paste into &ldquo;Base URL *&rdquo;
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Copy this endpoint URL and paste it into the{" "}
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Base URL*
                    </span>{" "}
                    input box:
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-md border bg-gray-50 dark:bg-gray-900 px-3 py-2">
                    <code className="text-xs break-all text-gray-900 dark:text-gray-100">
                      {webhookUrl}
                    </code>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopy(webhookUrl, "dialog-url")}
                      className="h-7 px-2 text-xs gap-1 shrink-0"
                    >
                      {copiedField === "dialog-url" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedField === "dialog-url" ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>
              </li>

              {/* Step 3 */}
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  3
                </span>
                <div className="space-y-1.5 flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    Fill in &ldquo;Webhook Secret *&rdquo;
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Enter your franchise name in the{" "}
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Webhook Secret*
                    </span>{" "}
                    field:
                  </p>
                  {webhookSecret && (
                    <div className="flex items-center justify-between gap-2 rounded-md border bg-gray-50 dark:bg-gray-900 px-3 py-2">
                      <code className="text-xs break-all text-gray-900 dark:text-gray-100">
                        {webhookSecret}
                      </code>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleCopy(webhookSecret, "dialog-secret")
                        }
                        className="h-7 px-2 text-xs gap-1 shrink-0"
                      >
                        {copiedField === "dialog-secret" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedField === "dialog-secret" ? "Copied" : "Copy"}
                      </Button>
                    </div>
                  )}
                </div>
              </li>

              {/* Step 4 */}
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  4
                </span>
                <div className="space-y-1 flex-1">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    Click &ldquo;Save&rdquo;
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Click the black{" "}
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Save
                    </span>{" "}
                    button in Pick & Drop. The{" "}
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      Connection Status
                    </span>{" "}
                    at the top will update once connected.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <DialogFooter>
            <Button
              type="button"
              onClick={() => setShowWebhookGuide(false)}
              className="w-full sm:w-auto"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
