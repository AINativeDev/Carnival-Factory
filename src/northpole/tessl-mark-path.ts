/**
 * The Tessl mark, exactly as tessl.io's logo draws it: one SVG path, 25 by 28
 * units, transcribed into canvas calls (issue #337). It is plain data rather
 * than a `Path2D`, so the recording canvas in the unit tests can draw it too.
 */

/** One canvas call of the mark's path, with its arguments in the logo's units. */
export type MarkStep =
  | ['moveTo', number, number]
  | ['lineTo', number, number]
  | ['bezierCurveTo', number, number, number, number, number, number]
  | ['closePath'];

/** How wide and tall the mark is, in the logo's units. */
export const MARK_SIZE = { w: 24.9025, h: 28 };

/** The mark's path: its seven pieces, one after another. */
export const MARK_PATH: MarkStep[] = [
  ['moveTo', 6.87137, 12.2181],
  ['bezierCurveTo', 6.87168, 11.9667, 7.1427, 11.8117, 7.35901, 11.9355],
  ['lineTo', 11.7957, 14.5036],
  ['lineTo', 11.7957, 20.2812],
  ['bezierCurveTo', 11.7957, 21.292, 12.8941, 21.9163, 13.7598, 21.4012],
  ['lineTo', 18.0221, 18.8605],
  ['lineTo', 18.0221, 25.1769],
  ['lineTo', 13.7473, 27.6516],
  ['bezierCurveTo', 12.9434, 28.1161, 11.9546, 28.1161, 11.1507, 27.6516],
  ['lineTo', 6.87137, 25.1769],
  ['lineTo', 6.87137, 12.2181],
  ['closePath'],
  ['moveTo', 24.9025, 19.7013],
  ['bezierCurveTo', 24.9024, 20.6306, 24.4075, 21.4902, 23.6037, 21.9549],
  ['lineTo', 19.3256, 24.4295],
  ['lineTo', 19.3256, 18.0857],
  ['lineTo', 24.9025, 14.7588],
  ['lineTo', 24.9025, 19.7013],
  ['closePath'],
  ['moveTo', 5.57365, 17.9774],
  ['lineTo', 5.57023, 17.9774],
  ['lineTo', 5.57023, 24.4262],
  ['lineTo', 1.29885, 21.9549],
  ['bezierCurveTo', 0.495145, 21.4902, 0.00016839, 20.6305, 0, 19.7013],
  ['lineTo', 0, 14.7554],
  ['lineTo', 5.57365, 17.9774],
  ['closePath'],
  ['moveTo', 23.6003, 6.04969],
  ['bezierCurveTo', 24.404, 6.51447, 24.8992, 7.37397, 24.8992, 8.3033],
  ['lineTo', 24.8992, 13.2446],
  ['lineTo', 13.5855, 19.9918],
  ['bezierCurveTo', 13.3693, 20.1227, 13.0958, 19.964, 13.0956, 19.7126],
  ['lineTo', 13.0956, 14.5115],
  ['lineTo', 18.5142, 11.3739],
  ['bezierCurveTo', 19.1632, 10.998, 19.1664, 10.0648, 18.5211, 9.68532],
  ['lineTo', 13.6846, 6.83697],
  ['lineTo', 19.3221, 3.5739],
  ['lineTo', 23.6003, 6.04969],
  ['closePath'],
  ['moveTo', 16.9021, 10.2436],
  ['bezierCurveTo', 17.1183, 10.3676, 17.1184, 10.6814, 16.9021, 10.8053],
  ['lineTo', 12.453, 13.3802],
  ['lineTo', 7.03884, 10.247],
  ['bezierCurveTo', 6.38961, 9.8714, 5.5777, 10.3401, 5.57365, 11.0913],
  ['lineTo', 5.57365, 16.4746],
  ['lineTo', 0, 13.2526],
  ['lineTo', 0, 8.3033],
  ['bezierCurveTo', 0, 7.37399, 0.495181, 6.51448, 1.29885, 6.04969],
  ['lineTo', 5.57707, 3.57048],
  ['lineTo', 16.9021, 10.2436],
  ['closePath'],
  ['moveTo', 13.6846, 6.83697],
  ['lineTo', 13.6823, 6.83925],
  ['lineTo', 13.6823, 6.83583],
  ['lineTo', 13.6846, 6.83697],
  ['closePath'],
  ['moveTo', 11.1507, 0.348424],
  ['bezierCurveTo', 11.9546, -0.116155, 12.9434, -0.116127, 13.7473, 0.348424],
  ['lineTo', 18.0221, 2.81966],
  ['lineTo', 12.3949, 6.07589],
  ['lineTo', 6.87137, 2.82307],
  ['lineTo', 11.1507, 0.348424],
  ['closePath'],
];
