// OpenTabletDriver filters the tablet editor knows, so "Add filter" can offer them with their real
// settings. Read from each plugin's C# source: `path` is the type name settings.json stores as
// "Path", `property` the C# property name it stores as "Property", `label` the [Property] text,
// `default` the property's default and `unit` its [Unit]. Filters not listed here still work: they
// show as free-form rows.
// Sources: github.com/OpenTabletDriver/TabletDriverFilters (Devocub, Hawku),
// github.com/shmkle/TemporalResampler.

export type KnownField = {
	property: string;
	label: string;
	kind: "number" | "bool";
	unit?: string;
	default: string;
};

export type KnownFilter = { path: string; name: string; blurb: string; fields: KnownField[] };

const num = (property: string, label: string, value: string, unit?: string): KnownField => ({
	property,
	label,
	kind: "number",
	default: value,
	...(unit ? { unit } : {})
});
const bool = (property: string, label: string, value: boolean): KnownField => ({
	property,
	label,
	kind: "bool",
	default: String(value)
});

export const KNOWN_FILTERS: KnownFilter[] = [
	{
		path: "TabletDriverFilters.Devocub.Antichatter",
		name: "Devocub Antichatter",
		blurb: "Smoothing that holds the cursor steady when the pen is still",
		fields: [
			num("Latency", "Latency", "2"),
			num("AntichatterStrength", "Antichatter Strength", "3"),
			num("AntichatterMultiplier", "Antichatter Multiplier", "1"),
			num("AntichatterOffsetX", "Antichatter Offset X", "0"),
			num("AntichatterOffsetY", "Antichatter Offset Y", "1"),
			bool("PredictionEnabled", "Prediction", false),
			num("PredictionStrength", "Prediction Strength", "1.1"),
			num("PredictionSharpness", "Prediction Sharpness", "1"),
			num("PredictionOffsetX", "Prediction Offset X", "3"),
			num("PredictionOffsetY", "Prediction Offset Y", "0.3")
		]
	},
	{
		path: "TabletDriverFilters.Hawku.Smoothing",
		name: "Hawku Smoothing",
		blurb: "Simple smoothing with one latency setting",
		fields: [num("Latency", "Latency", "2")]
	},
	{
		path: "OpenTabletDriver.Plugin.NoiseReduction",
		name: "Hawku Noise Reduction",
		blurb: "Averages the last few reports to cut jitter",
		fields: [
			num("Samples", "Buffer", "10"),
			num("DistanceThreshold", "Distance Threshold", "0.5", "mm")
		]
	},
	{
		path: "TemporalResampler",
		name: "Temporal Resampler",
		blurb: "Resamples reports to a steady rate, with optional prediction",
		fields: [
			num("frameShift", "Prediction Ratio", "0.5"),
			num("followRadius", "Follow Radius", "0", "mm"),
			num("latency", "Smoothing Latency", "0", "ms"),
			num("reverseSmoothing", "Reverse EMA", "1"),
			bool("extraFrames", "Maximize Frequency", true),
			bool("loggingEnabled", "Log Stats", false)
		]
	}
];

export const knownFilter = (path: string) => KNOWN_FILTERS.find((f) => f.path === path);
