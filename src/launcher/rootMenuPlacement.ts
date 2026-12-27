const sidePlacement = {
  bOverlapHorizontal: false,
  bOverlapVertical: true,
  bFitToWindow: true,
  bShiftToFitWindow: true,
} as const;

type PlacementOption = keyof typeof sidePlacement;
type MenuOptions = Partial<Record<PlacementOption, boolean>> & { title?: string };
interface NativeMenu {
  options: MenuOptions;
  position: { element?: Element; options?: MenuOptions };
  m_popupContextMenu?: { m_popup?: { window?: Window } };
  Hide?(): void;
}
interface MenuManager {
  GetAllMenus(): NativeMenu[];
  GetVisibleMenus?(): NativeMenu[];
  OnMenusChanged: { Register(update: () => void): { Unregister(): void } };
}
interface ContextDependency {
  memoizedValue?: Partial<MenuManager>;
  next?: ContextDependency;
}
interface Fiber {
  return?: Fiber;
  dependencies?: { firstContext?: ContextDependency };
}

function rootMenuManager(menus: HTMLElement) {
  const button = menus.querySelector(":scope > .RootMenuButton");
  const key = button && Object.keys(button).find((name) => name.startsWith("__reactFiber$"));
  if (!key) return;
  let fiber = (button as unknown as Record<string, Fiber>)[key];
  for (let depth = 0; fiber && depth < 6; depth++, fiber = fiber.return!) {
    for (let context = fiber.dependencies?.firstContext; context; context = context.next) {
      const manager = context.memoizedValue;
      if (typeof manager?.GetAllMenus === "function" && typeof manager.OnMenusChanged?.Register === "function")
        return manager as MenuManager;
    }
  }
}

export function placeRootMenus(menus: HTMLElement, onChange?: (active?: NativeMenu) => void) {
  const manager = rootMenuManager(menus);
  if (!manager) return;
  const mounted = new Map<MenuOptions, MenuOptions>();
  let active: NativeMenu | undefined;
  const keys = Object.keys(sidePlacement) as PlacementOption[];

  function restore(options: MenuOptions, original: MenuOptions) {
    for (const key of keys) {
      if (options[key] !== sidePlacement[key]) continue;
      if (Object.hasOwn(original, key)) options[key] = original[key];
      else delete options[key];
    }
    mounted.delete(options);
  }

  function sync() {
    const current = new Set<MenuOptions>();
    for (const { options, position } of manager!.GetAllMenus()) {
      const button = position?.element;
      if (!options || position?.options !== options || button?.parentElement !== menus ||
          !button?.matches(".RootMenuButton") || !options.title?.endsWith(" Root Menu")) continue;
      current.add(options);
      if (mounted.has(options) || !Object.isExtensible(options)) continue;
      mounted.set(options, { ...options });
      Object.assign(options, sidePlacement);
    }
    for (const [options, original] of mounted) {
      if (!current.has(options)) restore(options, original);
    }
    // Steam retains hidden popup instances. Only a visible child belongs to the hover area.
    const next = manager!.GetVisibleMenus?.().find(menu => current.has(menu.options));
    if (active !== next) {
      active = next;
      onChange?.(active);
    }
  }

  // The native manager also announces retained popups created after the header mounts.
  const subscription = manager.OnMenusChanged.Register(sync);
  sync();
  return () => {
    subscription.Unregister();
    if (active) onChange?.();
    for (const [options, original] of mounted) restore(options, original);
  };
}
