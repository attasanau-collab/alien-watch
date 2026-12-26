/**
 * Mutable high-frequency input state (keyboard, mouse, mobile virtual joystick)
 * so Three.js useFrame reads it at 60fps with zero React state overhead.
 */
export const inputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  jumpPressed: false,
  dodgePressed: false,
  attackPressed: false,
  skill1Pressed: false,
  skill2Pressed: false,
  ultimatePressed: false,
  interactPressed: false,
  lockOnPressed: false,

  // Virtual joystick axes (-1 to 1)
  joyX: 0,
  joyY: 0,

  // Accumulated look delta (mouse or touch drag)
  lookDeltaX: 0,
  lookDeltaY: 0,
  zoomDelta: 0,

  // Mouse drag flag for non-pointerlock orbit
  isMouseDragging: false,
  isPointerLocked: false,
};

export function resetInputPresses() {
  inputState.jumpPressed = false;
  inputState.dodgePressed = false;
  inputState.attackPressed = false;
  inputState.skill1Pressed = false;
  inputState.skill2Pressed = false;
  inputState.ultimatePressed = false;
  inputState.interactPressed = false;
  inputState.lockOnPressed = false;
}

export function clearAllInputs() {
  inputState.forward = false;
  inputState.backward = false;
  inputState.left = false;
  inputState.right = false;
  inputState.sprint = false;
  inputState.jump = false;
  inputState.joyX = 0;
  inputState.joyY = 0;
  inputState.lookDeltaX = 0;
  inputState.lookDeltaY = 0;
  inputState.zoomDelta = 0;
  resetInputPresses();
}
