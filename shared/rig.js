// Bind-pose joints, shared by the sculpting tool and the animated models. Characters face -z.
export const MONKEY = {
  // origin = midpoint between the eyes
  neck: [0, -0.115, 0.055], shoulder: [0.12, -0.185, 0.06], upper: 0.25, fore: 0.25, hip: [0.075, -0.45, 0.06],
};
export const ONI_BONES = [
  ['hips', null, [0, 1.02, 0]], ['spine', 'hips', [0, 1.2, 0.02]], ['chest', 'spine', [0, 1.42, 0.02]], ['neck', 'chest', [0, 1.63, 0]], ['head', 'neck', [0, 1.74, -0.05]],
  ['armL', 'chest', [-0.2, 1.56, 0.02]], ['foreL', 'armL', [-0.55, 1.56, 0.02]], ['handL', 'foreL', [-0.89, 1.56, 0.02]],
  ['armR', 'chest', [0.2, 1.56, 0.02]], ['foreR', 'armR', [0.55, 1.56, 0.02]], ['handR', 'foreR', [0.89, 1.56, 0.02]],
  ['legL', 'hips', [-0.11, 1.0, 0]], ['shinL', 'legL', [-0.12, 0.54, -0.02]], ['footL', 'shinL', [-0.12, 0.09, 0.03]],
  ['legR', 'hips', [0.11, 1.0, 0]], ['shinR', 'legR', [0.12, 0.54, -0.02]], ['footR', 'shinR', [0.12, 0.09, 0.03]],
];
