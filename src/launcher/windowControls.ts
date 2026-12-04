// Os eventos de arraste, duplo clique, minimizar e fechar continuam nos elementos do cliente.
export function hasWindowControls(top: HTMLElement) {
  const controls = top.querySelector(":scope > .TitleBar > .WindowControls .window-controls");
  return (
    !!top.querySelector(":scope > .TitleBar > .DragArea") &&
    !!controls?.querySelector(".minimizeButton") &&
    !!controls.querySelector(".maximizeButton, .restoreButton") &&
    !!controls.querySelector(".closeButton")
  );
}
