<template>
  <form class="form" @submit.prevent="onSubmit" novalidate>
    <section class="group">
      <h2 class="group__title">{{ labels.sectionTitle }}</h2>

      <label class="field">
        <span class="field__label">{{ labels.dateLabel }}</span>
        <input
          data-testid="receipt-date"
          type="date"
          class="field__control"
          v-model="form.date"
          @input="markDirty('date')"
          autocomplete="off"
        />
        <small class="field__error" v-if="hasError('date', 'required')">
          {{ labels.errors.dateRequired }}
        </small>
      </label>

      <label class="field">
        <span class="field__label">{{ labels.amountLabel }}</span>
        <input
          data-testid="receipt-amount"
          type="text"
          :placeholder="labels.amountPlaceholder"
          class="field__control"
          v-model="form.amount"
          @input="markDirty('amount')"
          autocomplete="off"
          inputmode="decimal"
        />
        <small class="field__error" v-if="hasError('amount', 'required')">
          {{ labels.errors.amountRequired }}
        </small>
        <small class="field__error" v-else-if="hasError('amount', 'pattern')">
          Formato incorrecto
        </small>
      </label>

      <label class="field field--short">
        <span class="field__label">{{ labels.cardLabel }}</span>
        <input
          data-testid="receipt-last4"
          type="text"
          :placeholder="labels.cardPlaceholder"
          class="field__control"
          v-model="form.cardLast4"
          @input="markDirty('cardLast4')"
          maxlength="4"
          inputmode="numeric"
          autocomplete="off"
        />
        <small
          class="field__error"
          v-if="
            hasError('cardLast4', 'required') ||
            hasError('cardLast4', 'pattern')
          "
        >
          {{ labels.errors.cardRequired }}
        </small>
      </label>
    </section>

    <!-- Error / Success Messages mapped to states -->
    <div class="state state--error" v-if="state === 'error'">
      <template v-if="errorType === 'not_found'">{{
        labels.error.notFound
      }}</template>
      <template v-else-if="errorType === 'gone'">{{
        labels.error.gone
      }}</template>
      <template v-else>{{ labels.error.generic }}</template>
    </div>

    <div class="state state--retry" v-if="state === 'rate_limited'">
      {{
        labels.error.rateLimitCountdown.replace(
          "{seconds}",
          retryCountdown.toString(),
        )
      }}
    </div>

    <button
      data-testid="receipt-submit"
      class="submit"
      type="submit"
      :disabled="state === 'loading' || state === 'rate_limited'"
    >
      {{ state === "loading" ? labels.submitting : labels.submit }}
    </button>

    <!-- Display PDF if loaded successfully -->
    <iframe
      class="pdf-preview"
      :src="pdfUrl"
      title="PDF Preview"
      v-if="state === 'success' && pdfUrl"
    ></iframe>
  </form>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, onUnmounted } from "vue";
import { lookup, downloadPdf as fetchPdfUrl } from "../../services/receipt-api";
import type { ApiError } from "../../services/receipt-api";

interface Props {
  locale?: string;
}

const props = withDefaults(defineProps<Props>(), {
  locale: "es",
});

type FormState = "idle" | "loading" | "success" | "error" | "rate_limited";

const state = ref<FormState>("idle");
const submitted = ref(false);
const pdfUrl = ref<string | null>(null);
const downloadToken = ref<string | null>(null);
const errorType = ref<ApiError["type"] | null>(null);
const retryCountdown = ref(0);

const form = reactive({
  date: "",
  amount: "",
  currency: "EUR",
  cardLast4: "",
});

const dirty = reactive({
  date: false,
  amount: false,
  cardLast4: false,
});

let retryTimer: ReturnType<typeof setInterval> | null = null;

const DEFAULT_LABELS = {
  sectionTitle: "Datos de la búsqueda",
  dateLabel: "Fecha de la carga",
  amountLabel: "Importe",
  amountPlaceholder: "0.00",
  cardLabel: "Últimos 4 dígitos de la tarjeta",
  cardPlaceholder: "0000",
  submit: "Solicitar recibo",
  submitting: "Enviando...",
  cardHint:
    "Si pagaste con Apple Pay, Google Pay u otro método móvil, usa los dígitos de la tarjeta virtual.",
  errors: {
    dateRequired: "Fecha obligatoria",
    amountRequired: "Importe obligatorio",
    cardRequired: "Obligatorio, exactamente 4 dígitos",
  },
  error: {
    notFound:
      "No se ha encontrado ningún ticket con los datos indicados. Contacta con atención al cliente.",
    gone: "Enlace caducado. Vuelve a solicitar el ticket.",
    rateLimit: "Demasiados intentos. Espera antes de volver a intentarlo.",
    rateLimitCountdown: "Puedes reintentar en {seconds}s",
    generic: "Ha ocurrido un error. Inténtalo más tarde.",
  },
};

const ENGLISH_LABELS = {
  sectionTitle: "Search details",
  dateLabel: "Charge date",
  amountLabel: "Amount",
  amountPlaceholder: "0.00",
  cardLabel: "Card last 4 digits",
  cardPlaceholder: "0000",
  submit: "Request receipt",
  submitting: "Sending...",
  cardHint:
    "If you paid with Apple Pay, Google Pay, or another mobile method, use the virtual card digits.",
  errors: {
    dateRequired: "Date is required",
    amountRequired: "Amount is required",
    cardRequired: "Required, exactly 4 digits",
  },
  error: {
    notFound:
      "No receipt found with the provided details. Please contact customer support.",
    gone: "Link expired. Please request the receipt again.",
    rateLimit: "Too many attempts. Please wait before trying again.",
    rateLimitCountdown: "You can retry in {seconds}s",
    generic: "An error occurred. Please try again later.",
  },
};

const labels = computed(() => {
  return props.locale === "en" ? ENGLISH_LABELS : DEFAULT_LABELS;
});

const markDirty = (field: keyof typeof dirty) => {
  dirty[field] = true;
};

const hasError = (
  field: keyof typeof dirty,
  errorTypeStr: "required" | "pattern",
) => {
  const isDirty = dirty[field] || submitted.value;
  if (!isDirty) return false;

  const value = form[field];

  if (errorTypeStr === "required") {
    return !value || value.trim() === "";
  }

  if (errorTypeStr === "pattern") {
    if (field === "amount") {
      return !/^\d+(\.\d{1,2})?$/.test(value);
    }
    if (field === "cardLast4") {
      return !/^\d{4}$/.test(value);
    }
  }

  return false;
};

const isValid = computed(() => {
  if (!form.date) return false;
  if (!form.amount || !/^\d+(\.\d{1,2})?$/.test(form.amount)) return false;
  if (!form.cardLast4 || !/^\d{4}$/.test(form.cardLast4)) return false;
  return true;
});

const clearRetryTimer = () => {
  if (retryTimer) {
    clearInterval(retryTimer);
    retryTimer = null;
  }
};

const startRetryCountdown = (seconds: number) => {
  retryCountdown.value = seconds;
  retryTimer = setInterval(() => {
    if (retryCountdown.value <= 1) {
      clearRetryTimer();
      retryCountdown.value = 0;
      state.value = "idle";
    } else {
      retryCountdown.value -= 1;
    }
  }, 1000);
};

const onSubmit = async () => {
  submitted.value = true;

  Object.keys(dirty).forEach((key) => {
    dirty[key as keyof typeof dirty] = true;
  });

  if (!isValid.value) {
    return;
  }

  state.value = "loading";
  errorType.value = null;
  clearRetryTimer();

  try {
    const amountParsed = parseFloat(form.amount.replace(",", "."));
    const result = await lookup({
      date: form.date,
      amount: amountParsed,
      currency: form.currency,
      card_last4: form.cardLast4,
    });

    downloadToken.value = result.download_token;
    const blobUrl = await fetchPdfUrl(result.download_token);
    pdfUrl.value = blobUrl;
    state.value = "success";
  } catch (error: any) {
    const apiError = error as ApiError;
    errorType.value = apiError.type;

    if (apiError.type === "rate_limit" && apiError.retryAfterSeconds) {
      state.value = "rate_limited";
      startRetryCountdown(apiError.retryAfterSeconds);
    } else {
      state.value = "error";
    }
  }
};

onMounted(() => {
  // Add some marker attribute if necessary, same as Angular data-hydrated
  document.querySelector(".form")?.setAttribute("data-hydrated", "true");
});

onUnmounted(() => {
  clearRetryTimer();
  if (pdfUrl.value) {
    URL.revokeObjectURL(pdfUrl.value);
  }
});
</script>

<style scoped>
.form {
  display: grid;
  gap: 20px;
}

.group {
  display: grid;
  gap: 14px;
}

.group__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: #1a2233;
}

/* ─── Fields ─── */

.field {
  display: grid;
  gap: 6px;
}

.field--short {
  max-width: 160px;
}

.field__label {
  font-size: 13px;
  color: #555;
  font-weight: 500;
}

.field__control {
  width: 100%;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid #ddd;
  background: #fafafa;
  font-size: 15px;
  color: #1a2233;
  outline: none;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.field__control::placeholder {
  color: #b0b0b0;
}

.field__control:focus {
  border-color: #5ca0f2;
  background: #fff;
}

.field__error {
  color: #b00020;
  font-size: 12px;
}

/* ─── States ─── */

.state {
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.4;
}

.state--error {
  background: #fde8e8;
  color: #b00020;
}

.state--retry {
  background: #e9f2ff;
  color: #1a5dab;
}

/* ─── Submit ─── */

.submit {
  width: 100%;
  padding: 16px;
  border-radius: 999px;
  border: 0;
  background: #e8455a;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.2s,
    opacity 0.2s;
}

.submit:hover:not(:disabled) {
  background: #d13a4e;
}

.submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pdf-preview {
  margin-top: 20px;
  width: 100%;
  height: 400px;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
}
</style>
