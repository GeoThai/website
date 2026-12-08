export const addressKitInstall = [
  { tool: 'npm', code: 'npm install @geothai/address-kit @geothai/core' },
  { tool: 'pnpm', code: 'pnpm add @geothai/address-kit @geothai/core' },
  { tool: 'yarn', code: 'yarn add @geothai/address-kit @geothai/core' },
  { tool: 'bun', code: 'bun add @geothai/address-kit @geothai/core' },
];

export const addressKitExamples = [
  {
    title: 'Headless controller',
    lang: 'js',
    code: `import {
  createAddressController, searchAddresses, getAddressLabels, formatAddress,
} from '@geothai/address-kit';

const controller = createAddressController({ locale: 'th' });
controller.setPostalCode('84360'); // Fills the unique match, Ko Tao
const [choice] = searchAddresses('Ko Tao', { limit: 1 });
if (choice) controller.selectOption(choice);

const { value, resolution } = controller.getState();
const labels = getAddressLabels(value.provinceCode, 'th');
const formatted = resolution.status === 'active'
  ? formatAddress(resolution.address, { prefixes: true, postalCode: value.postalCode })
  : '';
`,
  },
  {
    title: 'Light-DOM custom elements',
    lang: 'html',
    code: `<!-- Process this file with a bundler such as Vite. -->
<form id="address-form">
  <geothai-address locale="en" subdistrict="840503" postal-code="84360">
    <label>Province
      <select name="province"><option value="84">Surat Thani</option></select>
    </label>
    <label>District
      <select name="district"><option value="8405">Ko Pha-ngan</option></select>
    </label>
    <label>Subdistrict
      <select name="subdistrict"><option value="840503">Ko Tao</option></select>
    </label>
    <label>Postal code <input name="postalCode" inputmode="numeric" value="84360"></label>
    <geothai-autocomplete>
      <label>Find an address <input placeholder="Ko Tao"></label>
    </geothai-autocomplete>
  </geothai-address>
  <button>Submit</button>
</form>
<output id="result"></output>

<script type="module">
  import '@geothai/address-kit/element';

  const form = document.querySelector('#address-form');
  const result = document.querySelector('#result');
  form.addEventListener('addressselect', ({ detail }) => {
    result.textContent = detail.label;
  });
  form.addEventListener('addresschange', ({ detail }) => {
    result.textContent = detail.resolution.status;
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    result.textContent = JSON.stringify(Object.fromEntries(new FormData(form)));
  });
</script>
`,
  },
  {
    title: 'React 19',
    lang: 'tsx',
    code: `import {
  AddressAutocomplete, useAddressForm, useAddressAutocomplete,
} from '@geothai/address-kit/react';

export function ThaiAddressForm() {
  const form = useAddressForm({ locale: 'th' });
  const { state, getSelectProps, getPostalInputProps } = form;
  const fields = [
    ['province', state.options.provinces],
    ['district', state.options.districts],
    ['subdistrict', state.options.subdistricts],
  ] as const;

  return (
    <form>
      <label htmlFor="address-query">Find an address</label>
      <AddressAutocomplete id="address-query" onSelect={form.selectOption} />
      {fields.map(([field, options]) => (
        <label key={field}>
          {state.labels[field]}{' '}
          <select {...getSelectProps(field)} name={field}>
            <option value="">เลือก</option>
            {options.map((area) => (
              <option key={area.code} value={area.code}>{area.name_th}</option>
            ))}
          </select>
        </label>
      ))}
      <label>
        {state.labels.postalCode}{' '}
        <input {...getPostalInputProps()} name="postalCode" inputMode="numeric" />
      </label>
    </form>
  );
}

// Use this hook when you need your own list markup.
export function CustomSearch({ onSelect }: {
  onSelect: ReturnType<typeof useAddressForm>['selectOption'];
}) {
  const search = useAddressAutocomplete({ onSelect });
  return (
    <>
      <label htmlFor={search.inputId}>Find an address</label>
      <input {...search.getInputProps()} />
      <ul {...search.getListboxProps()}>
        {search.options.map((option, index) => (
          <li key={option.key} {...search.getOptionProps(index)}>{option.label}</li>
        ))}
      </ul>
    </>
  );
}
`,
  },
  {
    title: 'Abolished DOPA codes',
    lang: 'js',
    code: `import { createAddressController } from '@geothai/address-kit';
import { lookupAbolished, withAbolished } from '@geothai/address-kit/abolished';

const code = '104701';
const historical = lookupAbolished(code);
const controller = createAddressController({
  defaultValue: { subdistrictCode: code },
  abolished: withAbolished,
});

const { resolution } = controller.getState();
if (resolution.status === 'abolished') {
  const successorCodes = resolution.successors.map(({ subdistrict }) => subdistrict.code);
  // Offer the user 104702 (Bang Na Nuea) and 104703 (Bang Na Tai).
  // After the user chooses:
  controller.selectOption({ subdistrictCode: '104702' });
}
`,
  },
] as const;
