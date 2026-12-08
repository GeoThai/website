import { createAddressController, formatAddress } from '@geothai/address-kit';
import { withAbolished } from '@geothai/address-kit/abolished';
import '@geothai/address-kit/element';
import type { AddressLocale, AddressOption } from '@geothai/address-kit/types';

function required<T extends HTMLElement>(root: HTMLElement, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Address playground is missing ${selector}`);
  return element;
}

export function mountAddressPlayground(root: HTMLFieldSetElement) {
  const controller = createAddressController({ abolished: withAbolished });
  const search = required(root, '#address-search');
  const query = required<HTMLInputElement>(search, '#address-query');
  const listbox = required(search, '[role="listbox"]');
  listbox.setAttribute('aria-label', 'Address suggestions');
  listbox.className =
    'absolute inset-x-0 top-full z-10 mt-2 max-h-64 overflow-y-auto rounded-panel border border-line bg-white p-1 text-sm [&>li]:cursor-pointer [&>li]:rounded-panel [&>li]:px-4 [&>li]:py-3 [&>li:hover]:bg-mist [&>li[aria-selected=true]]:bg-mist';
  const postal = required<HTMLInputElement>(root, '#address-postal');
  const postalOptions = required<HTMLSelectElement>(root, '#address-postal-options');
  const postalHint = required(root, '#address-postal-hint');
  const prefixes = required<HTMLInputElement>(root, '#address-prefixes');
  const formatted = required(root, '#address-formatted');
  const successors = required(root, '#address-successors');
  const json = required(root, '#address-json');
  const copy = required<HTMLButtonElement>(root, '#address-copy');
  const copyStatus = required(root, '#address-copy-status');
  const languages = root.querySelectorAll<HTMLButtonElement>('[data-locale]');
  const fields = [
    { field: 'province', option: 'provinces', code: 'provinceCode', set: controller.setProvince },
    { field: 'district', option: 'districts', code: 'districtCode', set: controller.setDistrict },
    {
      field: 'subdistrict',
      option: 'subdistricts',
      code: 'subdistrictCode',
      set: controller.setSubdistrict,
    },
  ] as const;
  const controls = fields.map((field) => ({
    ...field,
    select: required<HTMLSelectElement>(root, `[data-field="${field.field}"]`),
    label: required(root, `[data-label="${field.field}"]`),
  }));

  function render() {
    const { value, resolution, locale, options, labels, postalFilter, invalidPostalCode } =
      controller.getState();
    const name = locale === 'th' ? 'name_th' : 'name_en';

    for (const { field, option, code, select, label } of controls) {
      label.textContent = labels[field];
      const choices = options[option].map((area) => new Option(area[name], area.code));
      if (resolution.status === 'abolished' && resolution.area.code === value[code]) {
        choices.push(new Option(`${resolution.area[name]} (${value[code]})`, value[code]));
      }
      select.replaceChildren(new Option('—', ''), ...choices);
      select.value = value[code];
      select.disabled = choices.length === 0;
    }

    required(root, '[data-label="postalCode"]').textContent = labels.postalCode;
    if (postal.value !== value.postalCode) postal.value = value.postalCode;
    postal.setAttribute('aria-invalid', String(invalidPostalCode));
    postalOptions.replaceChildren(
      new Option('Choose a postal code', ''),
      ...options.postalCodes.map((code) => new Option(code, code)),
    );
    postalOptions.value = options.postalCodes.includes(value.postalCode) ? value.postalCode : '';
    postalOptions.hidden = options.postalCodes.length < 2;

    let hint = 'Enter 5 digits to start from the postal code.';
    if (postalFilter && !value.subdistrictCode)
      hint = 'Choose from the areas that use this postal code.';
    if (options.postalCodes.length > 1) hint = 'This subdistrict has more than one postal code.';
    if (invalidPostalCode) hint = 'No active area uses this postal code.';
    postalHint.textContent = hint;

    const languageChanged = search.getAttribute('locale') !== locale;
    if (languageChanged) {
      clearSearch();
      search.setAttribute('locale', locale);
    }
    for (const button of languages) {
      button.setAttribute('aria-pressed', String(button.dataset.locale === locale));
    }
    prefixes.disabled = locale === 'en';
    formatted.lang = locale;
    formatted.textContent = 'Select a subdistrict to format the address.';
    if (resolution.status === 'active') {
      const postalCode = options.postalCodes.includes(value.postalCode) ? value.postalCode : '';
      formatted.textContent = formatAddress(resolution.address, {
        locale,
        prefixes: locale === 'th' && prefixes.checked,
        postalCode,
      });
    }
    successors.replaceChildren();
    successors.hidden = resolution.status !== 'abolished';
    if (resolution.status === 'abolished') {
      formatted.textContent = `${resolution.area[name]} · ${resolution.area.code} · abolished`;
      for (const { subdistrict } of resolution.successors) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'min-h-10 rounded-full border border-line px-4 text-sm hover:bg-mist';
        const code = document.createElement('span');
        code.className = 'tabular-nums';
        code.textContent = subdistrict.code;
        button.append(code, ` ${subdistrict[name]}`);
        button.addEventListener('click', () => {
          controller.selectOption({ subdistrictCode: subdistrict.code });
          controls[2]?.select.focus();
        });
        successors.append(button);
      }
    }
    json.textContent = JSON.stringify({ ...value, resolution }, null, 2);
    copy.textContent = 'Copy JSON';
    copyStatus.textContent = '';
  }

  function clearSearch() {
    query.value = '';
    query.dispatchEvent(new Event('input'));
  }

  for (const { select, set } of controls) {
    select.addEventListener('change', () => set(select.value));
  }
  postal.addEventListener('input', () => {
    postal.value = postal.value.replace(/[^0-9]/g, '').slice(0, 5);
    controller.setPostalCode(postal.value);
  });
  postalOptions.addEventListener('change', () => controller.setPostalCode(postalOptions.value));
  prefixes.addEventListener('change', render);

  query.addEventListener(
    'input',
    (event) => {
      if (event instanceof InputEvent && event.isComposing) event.stopImmediatePropagation();
    },
    { capture: true },
  );
  query.addEventListener('compositionend', () => query.dispatchEvent(new Event('input')));
  search.addEventListener('addressselect', (event) => {
    controller.selectOption((event as CustomEvent<AddressOption>).detail);
  });

  for (const button of languages) {
    const locale: AddressLocale = button.dataset.locale === 'en' ? 'en' : 'th';
    button.addEventListener('click', () => controller.setLocale(locale));
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-preset]')) {
    button.addEventListener('click', () => {
      clearSearch();
      const preset = button.dataset.preset;
      if (preset === '100203' || preset === '104701') {
        controller.setValue({ subdistrictCode: preset });
      } else {
        controller.reset();
        if (preset && preset !== 'reset') controller.setPostalCode(preset);
      }
    });
  }

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(json.textContent ?? '');
      copy.textContent = 'Copied';
      copyStatus.textContent = 'JSON copied to clipboard.';
    } catch {
      copy.textContent = 'Copy failed';
      copyStatus.textContent = 'Clipboard unavailable. Select and copy the JSON below.';
    }
  });

  controller.subscribe(render);
  render();
  root.disabled = false;
}
