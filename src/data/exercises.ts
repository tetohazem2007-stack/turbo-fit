import type {
  AnatomicalSegmentFocus,
  EquipmentType,
  ExerciseCategory,
  ExerciseItem,
  MachineVisualSubtype,
} from '../types';

export const EXERCISE_CATEGORIES: { id: ExerciseCategory; ar: string; en: string }[] = [
  { id: 'quads', ar: 'الأماميات (الرباعية)', en: 'Quadriceps' },
  { id: 'hamstrings', ar: 'الخلفيات', en: 'Hamstrings' },
  { id: 'glutes', ar: 'الجلوتس', en: 'Glutes' },
  { id: 'chest', ar: 'الصدر', en: 'Chest' },
  { id: 'back', ar: 'الظهر', en: 'Back' },
  { id: 'shoulders', ar: 'العضلات الدالية', en: 'Deltoids' },
  { id: 'biceps', ar: 'البايسبس', en: 'Biceps' },
  { id: 'triceps', ar: 'الترايسبس', en: 'Triceps' },
  { id: 'forearms', ar: 'الساعد', en: 'Forearms' },
  { id: 'calves', ar: 'السمانة', en: 'Calves' },
  { id: 'abs', ar: 'البطن والكور', en: 'Abs / Core' },
];

export const EQUIPMENT_TYPE_LABELS: Record<EquipmentType, { ar: string; en: string }> = {
  barbell: { ar: 'بار', en: 'Barbell' },
  dumbbell: { ar: 'دمبل', en: 'Dumbbell' },
  cable: { ar: 'كابل', en: 'Cable' },
  machine: { ar: 'جهاز', en: 'Machine' },
  bodyweight: { ar: 'وزن الجسم', en: 'Bodyweight' },
};

/**
 * Expanded Categorized Exercise Library (80+ movements with heavy Quadriceps depth
 * and complete multi-group coverage across Compound, Barbell, Dumbbell, Cable, Machine,
 * and Bodyweight movements).
 * Always uses exact deltoid segments (front_delts / side_delts / rear_delts) — never generic "shoulders".
 * Default sets = 3 per exercise. No video links or embedded players.
 */
export const EXERCISE_LIBRARY: ExerciseItem[] = [
  // ==================== QUADRICEPS (17) ====================
  {
    id: 'barbell_squat',
    name: { ar: 'سكوات خلفي بالبار', en: 'Barbell Back Squat' },
    category: 'quads',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'lower_back', 'abs'],
    equipment: { ar: 'بار أوليمبي وراك سكوات', en: 'Barbell & Squat Rack' },
    equipmentType: 'barbell',
    visualSubtype: 'squat_rack',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '6-10',
  },
  {
    id: 'high_bar_squat',
    name: { ar: 'سكوات بار عالي (هاي بار سكوات)', en: 'High-Bar Back Squat' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'abs', 'lower_back'],
    equipment: { ar: 'بار أوليمبي وراك سكوات', en: 'Barbell & Squat Rack' },
    equipmentType: 'barbell',
    visualSubtype: 'squat_rack',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
      ],
      assistingHeads: [{ en: 'Rectus femoris', ar: 'المستقيمة الفخذية' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 'front_squat',
    name: { ar: 'سكوات أمامي بالبار', en: 'Barbell Front Squat' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'abs', 'upper_back'],
    equipment: { ar: 'بار أوليمبي وراك سكوات', en: 'Barbell & Squat Rack' },
    equipmentType: 'barbell',
    visualSubtype: 'squat_rack',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
      ],
      assistingHeads: [{ en: 'Vastus lateralis', ar: 'المتسعة الوحشية' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 'hack_squat_machine',
    name: { ar: 'هاك سكوات على الجهاز', en: 'Hack Squat Machine' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: { ar: 'جهاز الهاك سكوات', en: 'Hack Squat Machine' },
    equipmentType: 'machine',
    visualSubtype: 'hack_pendulum',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'pendulum_squat',
    name: { ar: 'بندولوم سكوات على الجهاز', en: 'Pendulum Squat Machine' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'calves'],
    equipment: { ar: 'جهاز البندولوم سكوات', en: 'Pendulum Squat Machine' },
    equipmentType: 'machine',
    visualSubtype: 'hack_pendulum',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
      ],
      assistingHeads: [{ en: 'Rectus femoris', ar: 'المستقيمة الفخذية' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-12',
  },
  {
    id: 'leg_press',
    name: { ar: 'دفع أرجل (ليج بريس)', en: '45° Leg Press' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: { ar: 'جهاز الليج بريس 45°', en: '45° Leg Press Machine' },
    equipmentType: 'machine',
    visualSubtype: 'leg_press',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'single_leg_press',
    name: { ar: 'دفع أرجل فردي (سينجل ليج بريس)', en: 'Single-Leg Press' },
    category: 'quads',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: { ar: 'جهاز الليج بريس 45°', en: '45° Leg Press Machine' },
    equipmentType: 'machine',
    visualSubtype: 'leg_press',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
      ],
      assistingHeads: [{ en: 'Gluteus medius', ar: 'الألوية الوسطى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12 / leg',
  },
  {
    id: 'bulgarian_split_squat',
    name: { ar: 'سكوات بلغاري فردي بالدمبل', en: 'Bulgarian Split Squat' },
    category: 'quads',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'abs'],
    equipment: { ar: 'دمبل وبنش مستوي', en: 'Dumbbells & Bench' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10 / leg',
  },
  {
    id: 'walking_lunges',
    name: { ar: 'طعن بالمشي بالدمبل (لانجز)', en: 'Walking Lunges' },
    category: 'quads',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves'],
    equipment: { ar: 'دمبل', en: 'Dumbbells' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '12 / leg',
  },
  {
    id: 'reverse_lunges',
    name: { ar: 'طعن خلفي بالدمبل (ريفيرس لانجز)', en: 'Reverse Lunges' },
    category: 'quads',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'abs'],
    equipment: { ar: 'دمبل أو بار', en: 'Dumbbells / Barbell' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12 / leg',
  },
  {
    id: 'step_ups',
    name: { ar: 'صعود الصندوق بالدمبل (ستيب أبس)', en: 'Dumbbell Step-Ups' },
    category: 'quads',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves'],
    equipment: { ar: 'دمبل وصندوق / بنش', en: 'Dumbbells & Box' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12 / leg',
  },
  {
    id: 'sissy_squat',
    name: { ar: 'سيسي سكوات (تركيز المستقيمة الفخذية)', en: 'Sissy Squat' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['abs', 'calves'],
    equipment: { ar: 'ستاند سيسي سكوات / وزن الجسم', en: 'Sissy Squat Stand / Bodyweight' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
      ],
      assistingHeads: [{ en: 'Vastus lateralis', ar: 'المتسعة الوحشية' }],
    },
    defaultSets: 3,
    defaultReps: '10-15',
  },
  {
    id: 'spanish_squat',
    name: { ar: 'سبانيش سكوات (بحزام المقاومة)', en: 'Spanish Squat' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'abs'],
    equipment: { ar: 'حزام مقاومة / وزن الجسم', en: 'Heavy Strap / Bodyweight' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
      ],
      assistingHeads: [{ en: 'Vastus lateralis', ar: 'المتسعة الوحشية' }],
    },
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'leg_extension',
    name: { ar: 'رفرفة أمامي للرجل (ليج إكستنشن)', en: 'Seated Leg Extension' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    equipment: { ar: 'جهاز الأماميات (ليج إكستنشن)', en: 'Leg Extension Machine' },
    equipmentType: 'machine',
    visualSubtype: 'leg_ext_curl',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
      ],
    },
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'single_leg_extension',
    name: { ar: 'رفرفة أمامي فردي للرجل', en: 'Single-Leg Extension' },
    category: 'quads',
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    equipment: { ar: 'جهاز الأماميات (ليج إكستنشن)', en: 'Leg Extension Machine' },
    equipmentType: 'machine',
    visualSubtype: 'leg_ext_curl',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
      ],
    },
    defaultSets: 3,
    defaultReps: '12-15 / leg',
  },
  {
    id: 'goblet_squat',
    name: { ar: 'جوبلت سكوات بالدمبل', en: 'Goblet Squat' },
    category: 'quads',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['abs', 'upper_back'],
    equipment: { ar: 'دمبل', en: 'Dumbbell' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-15',
  },
  {
    id: 'belt_squat',
    name: { ar: 'بيلت سكوات (سكوات بالحزام على الجهاز)', en: 'Belt Squat Machine' },
    category: 'quads',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves'],
    equipment: { ar: 'جهاز البيلت سكوات', en: 'Belt Squat Machine' },
    equipmentType: 'machine',
    visualSubtype: 'hack_pendulum',
    anatomicalFocus: {
      region: 'quads',
      activeHeads: [
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },

  // ==================== HAMSTRINGS (7) ====================
  {
    id: 'romanian_deadlift',
    name: { ar: 'ديدليفت روماني بالبار (RDL)', en: 'Romanian Deadlift (RDL)' },
    category: 'hamstrings',
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['lower_back', 'forearms'],
    equipment: { ar: 'بار أوليمبي', en: 'Olympic Barbell' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_free',
    anatomicalFocus: {
      region: 'hamstrings_glutes',
      activeHeads: [
        { en: 'Biceps femoris', ar: 'ذات الرأسين الفخذية' },
        { en: 'Semitendinosus', ar: 'نصف الوترية' },
      ],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 'db_romanian_deadlift',
    name: { ar: 'ديدليفت روماني بالدمبل', en: 'Dumbbell Romanian Deadlift' },
    category: 'hamstrings',
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['lower_back', 'forearms'],
    equipment: { ar: 'دمبل', en: 'Dumbbells' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'stiff_leg_deadlift',
    name: { ar: 'ديدليفت بأرجل مستقيمة بالبار', en: 'Stiff-Leg Barbell Deadlift' },
    category: 'hamstrings',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'lower_back'],
    equipment: { ar: 'بار أوليمبي', en: 'Olympic Barbell' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_free',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 'seated_leg_curl',
    name: { ar: 'ثني أرجل خلفي جالس (ليج كيرل)', en: 'Seated Leg Curl' },
    category: 'hamstrings',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['calves'],
    equipment: { ar: 'جهاز الخلفيات الجالس', en: 'Seated Leg Curl Machine' },
    equipmentType: 'machine',
    visualSubtype: 'leg_ext_curl',
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'lying_leg_curl',
    name: { ar: 'ثني أرجل خلفي نائم', en: 'Lying Leg Curl' },
    category: 'hamstrings',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['calves'],
    equipment: { ar: 'جهاز الخلفيات النائم', en: 'Lying Leg Curl Machine' },
    equipmentType: 'machine',
    visualSubtype: 'leg_ext_curl',
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'nordic_hamstring_curl',
    name: { ar: 'نورديك هامسترينج كيرل', en: 'Nordic Hamstring Curl' },
    category: 'hamstrings',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'calves'],
    equipment: { ar: 'وزن الجسم', en: 'Bodyweight' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    defaultSets: 3,
    defaultReps: '6-10',
  },
  {
    id: 'cable_pull_through',
    name: { ar: 'سحب كابل سفلي للخلفيات والجلوتس', en: 'Cable Pull-Through' },
    category: 'hamstrings',
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['lower_back'],
    equipment: { ar: 'كابل سفلي وحبل', en: 'Low Cable & Rope' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '12-15',
  },

  // ==================== GLUTES (4) ====================
  {
    id: 'hip_thrust',
    name: { ar: 'هيب ثراست بالبار (جلوتس)', en: 'Barbell Hip Thrust' },
    category: 'glutes',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings', 'quads'],
    equipment: { ar: 'بار أوليمبي وبنش', en: 'Barbell & Bench' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_bench',
    anatomicalFocus: {
      region: 'hamstrings_glutes',
      activeHeads: [
        { en: 'Gluteus maximus', ar: 'الألوية الكبرى' },
        { en: 'Gluteus medius', ar: 'الألوية الوسطى' },
      ],
      assistingHeads: [{ en: 'Biceps femoris', ar: 'ذات الرأسين الفخذية' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'hip_thrust_machine',
    name: { ar: 'هيب ثراست على الجهاز (جلوت درايف)', en: 'Glute Drive / Hip Thrust Machine' },
    category: 'glutes',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: { ar: 'جهاز الهيب ثراست', en: 'Hip Thrust Machine' },
    equipmentType: 'machine',
    visualSubtype: 'leg_press',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-15',
  },
  {
    id: 'cable_glute_kickback',
    name: { ar: 'رفس خلفي للجلوتس بالكابل', en: 'Cable Glute Kickbacks' },
    category: 'glutes',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: { ar: 'كابل سفلي ورباط كاحل', en: 'Low Cable & Ankle Strap' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    defaultSets: 3,
    defaultReps: '12-15 / leg',
  },
  {
    id: 'hip_abduction_machine',
    name: { ar: 'فتح الورك للجلوتس الجانبية على الجهاز', en: 'Seated Hip Abduction Machine' },
    category: 'glutes',
    primaryMuscles: ['glutes'],
    secondaryMuscles: [],
    equipment: { ar: 'جهاز فتح الورك', en: 'Hip Abduction Machine' },
    equipmentType: 'machine',
    visualSubtype: 'leg_ext_curl',
    anatomicalFocus: {
      region: 'hamstrings_glutes',
      activeHeads: [{ en: 'Gluteus medius', ar: 'الألوية الوسطى' }],
      assistingHeads: [{ en: 'Gluteus maximus', ar: 'الألوية الكبرى' }],
    },
    defaultSets: 3,
    defaultReps: '15-20',
  },

  // ==================== CHEST (9) ====================
  {
    id: 'bench_press',
    name: { ar: 'بنش بريس بار (صدر مستوي)', en: 'Barbell Bench Press' },
    category: 'chest',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: { ar: 'بار أوليمبي وبنش مستوي', en: 'Barbell & Flat Bench' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_bench',
    anatomicalFocus: {
      region: 'chest',
      activeHeads: [
        { en: 'Sternocostal head (Mid chest)', ar: 'القصّية الضلعية (وسط الصدر)' },
        { en: 'Clavicular head (Upper chest)', ar: 'الترقوية (أعلى الصدر)' },
      ],
      assistingHeads: [{ en: 'Anterior deltoid', ar: 'الدالية الأمامية' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 'incline_barbell_press',
    name: { ar: 'ضغط صدر عالي بالبار', en: 'Incline Barbell Bench Press' },
    category: 'chest',
    primaryMuscles: ['chest', 'front_delts'],
    secondaryMuscles: ['triceps'],
    equipment: { ar: 'بار أوليمبي وبنش مائل', en: 'Barbell & Incline Bench' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_bench',
    anatomicalFocus: {
      region: 'chest',
      activeHeads: [{ en: 'Clavicular head (Upper chest)', ar: 'الترقوية (أعلى الصدر)' }],
      assistingHeads: [{ en: 'Anterior deltoid', ar: 'الدالية الأمامية' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 'incline_db_press',
    name: { ar: 'ضغط صدر عالي بالدمبل', en: 'Incline Dumbbell Press' },
    category: 'chest',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: { ar: 'دمبل وبنش مائل', en: 'Dumbbells & Incline Bench' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'chest',
      activeHeads: [{ en: 'Clavicular head (Upper chest)', ar: 'الترقوية (أعلى الصدر)' }],
      assistingHeads: [{ en: 'Anterior deltoid', ar: 'الدالية الأمامية' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'flat_db_press',
    name: { ar: 'ضغط صدر مستوي بالدمبل', en: 'Flat Dumbbell Bench Press' },
    category: 'chest',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: { ar: 'دمبل وبنش مستوي', en: 'Dumbbells & Flat Bench' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'machine_chest_press',
    name: { ar: 'ضغط صدر على الجهاز (شيست بريس)', en: 'Machine Chest Press' },
    category: 'chest',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: { ar: 'جهاز ضغط الصدر', en: 'Chest Press Machine' },
    equipmentType: 'machine',
    visualSubtype: 'chest_press_machine',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'pec_deck_fly',
    name: { ar: 'فراشة صدر على الجهاز (بيك ديك)', en: 'Pec Deck Machine Fly' },
    category: 'chest',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    equipment: { ar: 'جهاز الفراشة (بيك ديك)', en: 'Pec Deck Machine' },
    equipmentType: 'machine',
    visualSubtype: 'pec_deck',
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'cable_fly',
    name: { ar: 'تفتيح صدر بالكابل', en: 'Standing Cable Fly' },
    category: 'chest',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    equipment: { ar: 'جهاز الكابل المزدوج', en: 'Dual Cable Crossover' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'chest_dips',
    name: { ar: 'متوازي للصدر', en: 'Chest Dips' },
    category: 'chest',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts'],
    equipment: { ar: 'جهاز المتوازي (وزن الجسم)', en: 'Dip Bars (Bodyweight)' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-12',
  },
  {
    id: 'push_ups',
    name: { ar: 'تمرين الضغط (بوش أب)', en: 'Standard Push-Ups' },
    category: 'chest',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps', 'abs'],
    equipment: { ar: 'وزن الجسم', en: 'Bodyweight' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '12-20',
  },

  // ==================== BACK (10) ====================
  {
    id: 'conventional_deadlift',
    name: { ar: 'ديدليفت تقليدي بالبار', en: 'Conventional Barbell Deadlift' },
    category: 'back',
    primaryMuscles: ['lower_back', 'glutes', 'hamstrings'],
    secondaryMuscles: ['lats', 'upper_back', 'traps', 'forearms'],
    equipment: { ar: 'بار أوليمبي وأوزان', en: 'Olympic Barbell' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_free',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '5-8',
  },
  {
    id: 'pull_ups',
    name: { ar: 'عقلة بقبضة واسعة (بول أب)', en: 'Wide-Grip Pull-Ups' },
    category: 'back',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['upper_back', 'biceps', 'rear_delts', 'forearms'],
    equipment: { ar: 'بار العقلة (وزن الجسم)', en: 'Pull-Up Bar (Bodyweight)' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '6-10',
  },
  {
    id: 'lat_pulldown',
    name: { ar: 'سحب عالي واسع (لات بول داون)', en: 'Wide-Grip Lat Pulldown' },
    category: 'back',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['upper_back', 'biceps', 'rear_delts'],
    equipment: { ar: 'جهاز السحب العالي بالكابل', en: 'Lat Pulldown Cable' },
    equipmentType: 'cable',
    visualSubtype: 'lat_pulldown',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'barbell_row',
    name: { ar: 'تجديف بالبار (باربيل رو)', en: 'Bent-Over Barbell Row' },
    category: 'back',
    primaryMuscles: ['upper_back', 'lats'],
    secondaryMuscles: ['rear_delts', 'biceps', 'lower_back'],
    equipment: { ar: 'بار أوليمبي', en: 'Barbell' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_free',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 't_bar_row',
    name: { ar: 'تجديف تي بار (T-Bar Row)', en: 'T-Bar Row Machine' },
    category: 'back',
    primaryMuscles: ['upper_back', 'lats'],
    secondaryMuscles: ['rear_delts', 'biceps', 'traps'],
    equipment: { ar: 'جهاز التي بار', en: 'T-Bar Row Machine' },
    equipmentType: 'machine',
    visualSubtype: 'row_machine',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-12',
  },
  {
    id: 'seated_cable_row',
    name: { ar: 'سحب أرضي جالس بالكابل', en: 'Seated Cable Row' },
    category: 'back',
    primaryMuscles: ['upper_back', 'lats'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: { ar: 'جهاز الكابل الأرضي', en: 'Seated Row Cable' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'chest_supported_row_machine',
    name: { ar: 'تجديف صدر مدعوم على الجهاز', en: 'Chest-Supported Machine Row' },
    category: 'back',
    primaryMuscles: ['upper_back', 'lats'],
    secondaryMuscles: ['rear_delts', 'biceps'],
    equipment: { ar: 'جهاز التجديف (تشيست سابورتد)', en: 'Row Machine' },
    equipmentType: 'machine',
    visualSubtype: 'row_machine',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'single_arm_db_row',
    name: { ar: 'تجديف فردي بالدمبل', en: 'Single-Arm Dumbbell Row' },
    category: 'back',
    primaryMuscles: ['lats', 'upper_back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: { ar: 'دمبل وبنش مستوي', en: 'Dumbbell & Bench' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'straight_arm_pulldown',
    name: { ar: 'سحب كابل بذراع مستقيمة لللاتس', en: 'Straight-Arm Cable Pulldown' },
    category: 'back',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['rear_delts', 'triceps', 'abs'],
    equipment: { ar: 'كابل عالي وبار مستقيم', en: 'High Cable & Bar' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'back_extension',
    name: { ar: 'تمرين القطنية (أسفل الظهر)', en: 'Hyperextension (Lower Back)' },
    category: 'back',
    primaryMuscles: ['lower_back'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: { ar: 'جهاز القطنية', en: 'Hyperextension Bench' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    defaultSets: 3,
    defaultReps: '12-15',
  },

  // ==================== SEGMENTED DELTOIDS (ANTERIOR / LATERAL / POSTERIOR) (10) ====================
  {
    id: 'overhead_press',
    name: { ar: 'ضغط علوي بالبار (أوفرهيد بريس)', en: 'Barbell Overhead Press' },
    category: 'shoulders',
    primaryMuscles: ['front_delts', 'side_delts'],
    secondaryMuscles: ['triceps', 'traps', 'abs'],
    equipment: { ar: 'بار أوليمبي', en: 'Barbell' },
    equipmentType: 'barbell',
    visualSubtype: 'squat_rack',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [
        { en: 'Anterior deltoid', ar: 'الدالية الأمامية' },
        { en: 'Lateral deltoid', ar: 'الدالية الجانبية' },
      ],
      assistingHeads: [{ en: 'Upper Trapezius & Triceps', ar: 'الترابيس والترايسبس' }],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 'seated_db_overhead_press',
    name: { ar: 'ضغط جالس بالدمبل للدالية الأمامية', en: 'Seated Dumbbell Overhead Press' },
    category: 'shoulders',
    primaryMuscles: ['front_delts', 'side_delts'],
    secondaryMuscles: ['triceps', 'traps'],
    equipment: { ar: 'دمبل وبنش قائم', en: 'Dumbbells & Upright Bench' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [
        { en: 'Anterior deltoid', ar: 'الدالية الأمامية' },
        { en: 'Lateral deltoid', ar: 'الدالية الجانبية' },
      ],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'machine_overhead_press',
    name: { ar: 'ضغط علوي على الجهاز للدالية', en: 'Machine Overhead Press' },
    category: 'shoulders',
    primaryMuscles: ['front_delts', 'side_delts'],
    secondaryMuscles: ['triceps', 'traps'],
    equipment: { ar: 'جهاز الضغط العلوي', en: 'Overhead Press Machine' },
    equipmentType: 'machine',
    visualSubtype: 'chest_press_machine',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [
        { en: 'Anterior deltoid', ar: 'الدالية الأمامية' },
        { en: 'Lateral deltoid', ar: 'الدالية الجانبية' },
      ],
    },
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'lateral_raise',
    name: { ar: 'رفرفة جانبية بالدمبل', en: 'Dumbbell Lateral Raises' },
    category: 'shoulders',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['traps', 'front_delts'],
    equipment: { ar: 'دمبل', en: 'Dumbbells' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [{ en: 'Lateral deltoid', ar: 'الدالية الجانبية' }],
      assistingHeads: [{ en: 'Anterior deltoid', ar: 'الدالية الأمامية' }],
    },
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'cable_lateral_raise',
    name: { ar: 'رفرفة جانبية بالكابل الفردي', en: 'Single-Arm Cable Lateral Raise' },
    category: 'shoulders',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['traps'],
    equipment: { ar: 'جهاز الكابل ومقبض فردي', en: 'Low Cable & Handle' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [{ en: 'Lateral deltoid', ar: 'الدالية الجانبية' }],
    },
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'machine_lateral_raise',
    name: { ar: 'رفرفة جانبية على الجهاز', en: 'Machine Lateral Raise' },
    category: 'shoulders',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['traps'],
    equipment: { ar: 'جهاز الرفرفة الجانبية', en: 'Lateral Raise Machine' },
    equipmentType: 'machine',
    visualSubtype: 'pec_deck',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [{ en: 'Lateral deltoid', ar: 'الدالية الجانبية' }],
    },
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'db_front_raise',
    name: { ar: 'رفرفة أمامية بالدمبل', en: 'Dumbbell Front Raises' },
    category: 'shoulders',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts', 'chest'],
    equipment: { ar: 'دمبل', en: 'Dumbbells' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [{ en: 'Anterior deltoid', ar: 'الدالية الأمامية' }],
      assistingHeads: [{ en: 'Lateral deltoid', ar: 'الدالية الجانبية' }],
    },
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'face_pull',
    name: { ar: 'سحب الحبل للوجه (فيس بول)', en: 'Cable Face Pulls' },
    category: 'shoulders',
    primaryMuscles: ['rear_delts'],
    secondaryMuscles: ['upper_back', 'traps'],
    equipment: { ar: 'كابل عالي وحبل', en: 'Cable & Rope' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [{ en: 'Posterior deltoid', ar: 'الدالية الخلفية' }],
      assistingHeads: [{ en: 'Rhomboids & Mid-Traps', ar: 'أعلى الظهر والترابيس' }],
    },
    defaultSets: 3,
    defaultReps: '15-20',
  },
  {
    id: 'rear_delt_fly',
    name: { ar: 'فراشة خلفي للدالية الخلفية', en: 'Reverse Pec Deck (Rear Delt Fly)' },
    category: 'shoulders',
    primaryMuscles: ['rear_delts'],
    secondaryMuscles: ['upper_back', 'traps'],
    equipment: { ar: 'جهاز الفراشة العكسي', en: 'Reverse Pec Deck Machine' },
    equipmentType: 'machine',
    visualSubtype: 'pec_deck',
    anatomicalFocus: {
      region: 'deltoids',
      activeHeads: [{ en: 'Posterior deltoid', ar: 'الدالية الخلفية' }],
    },
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'dumbbell_shrugs',
    name: { ar: 'ترابيس بالدمبل (شراجز)', en: 'Dumbbell Shrugs' },
    category: 'shoulders',
    primaryMuscles: ['traps'],
    secondaryMuscles: ['forearms', 'rear_delts'],
    equipment: { ar: 'دمبل', en: 'Dumbbells' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    defaultSets: 3,
    defaultReps: '12-15',
  },

  // ==================== BICEPS (6) ====================
  {
    id: 'bicep_curl',
    name: { ar: 'تبادل بايسبس بالدمبل', en: 'Dumbbell Bicep Curls' },
    category: 'biceps',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: { ar: 'دمبل', en: 'Dumbbells' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'incline_db_curl',
    name: { ar: 'بايسبس على البنش المائل بالدمبل', en: 'Incline Dumbbell Curl' },
    category: 'biceps',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: { ar: 'دمبل وبنش مائل', en: 'Dumbbells & Incline Bench' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'arms',
      activeHeads: [{ en: 'Biceps brachii (Long head)', ar: 'الرأس الطويل للبايسبس' }],
    },
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'barbell_curl',
    name: { ar: 'بايسبس بالبار الزجزاج / المستقيم', en: 'EZ-Bar / Barbell Bicep Curl' },
    category: 'biceps',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: { ar: 'بار زجزاج أو مستقيم', en: 'EZ-Bar / Barbell' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_free',
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'hammer_curl',
    name: { ar: 'هامر كيرل (شاكوش للباي والساعد)', en: 'Dumbbell Hammer Curls' },
    category: 'biceps',
    primaryMuscles: ['biceps', 'forearms'],
    secondaryMuscles: [],
    equipment: { ar: 'دمبل', en: 'Dumbbells' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    anatomicalFocus: {
      region: 'arms',
      activeHeads: [
        { en: 'Brachialis', ar: 'العضدية (البراكياليس)' },
        { en: 'Brachioradialis', ar: 'العضدية الكعبرية (الساعد)' },
      ],
    },
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'cable_bicep_curl',
    name: { ar: 'بايسبس بالكابل السفلي', en: 'Low Cable Bicep Curl' },
    category: 'biceps',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: { ar: 'جهاز الكابل السفلي', en: 'Low Cable & Straight Bar' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'preacher_curl',
    name: { ar: 'بايسبس ارتكاز على الجهاز (بريتشر)', en: 'Machine Preacher Curl' },
    category: 'biceps',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    equipment: { ar: 'جهاز البريتشر كيرل', en: 'Preacher Curl Machine' },
    equipmentType: 'machine',
    visualSubtype: 'row_machine',
    defaultSets: 3,
    defaultReps: '10-12',
  },

  // ==================== TRICEPS (5) ====================
  {
    id: 'tricep_pushdown',
    name: { ar: 'دفع ترايسبس بالحبل على الكابل', en: 'Tricep Rope Pushdown' },
    category: 'triceps',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['forearms'],
    equipment: { ar: 'كابل عالي وحبل', en: 'High Cable & Rope' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    anatomicalFocus: {
      region: 'arms',
      activeHeads: [
        { en: 'Triceps lateral head', ar: 'الرأس الجانبي للترايسبس' },
        { en: 'Triceps medial head', ar: 'الرأس الإنسي للترايسبس' },
      ],
    },
    defaultSets: 3,
    defaultReps: '12-15',
  },
  {
    id: 'overhead_tricep_ext',
    name: { ar: 'تمديد ترايسبس خلف الرأس بالكابل', en: 'Overhead Cable Tricep Extension' },
    category: 'triceps',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: { ar: 'كابل وحبل', en: 'Cable & Rope' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    anatomicalFocus: {
      region: 'arms',
      activeHeads: [{ en: 'Triceps long head', ar: 'الرأس الطويل للترايسبس' }],
    },
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'skull_crushers',
    name: { ar: 'ترايسبس نائم بالبار (سكال كراشر)', en: 'EZ-Bar Skull Crushers' },
    category: 'triceps',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['forearms'],
    equipment: { ar: 'بار زجزاج وبنش مستوي', en: 'EZ-Bar & Flat Bench' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_bench',
    defaultSets: 3,
    defaultReps: '10-12',
  },
  {
    id: 'close_grip_bench',
    name: { ar: 'بنش بريس بقبضة ضيقة للترايسبس', en: 'Close-Grip Barbell Bench Press' },
    category: 'triceps',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['chest', 'front_delts'],
    equipment: { ar: 'بار أوليمبي وبنش مستوي', en: 'Barbell & Flat Bench' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_bench',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '8-10',
  },
  {
    id: 'machine_tricep_dip',
    name: { ar: 'جهاز دفع الترايسبس (ديبس ماشين)', en: 'Seated Tricep Dip Machine' },
    category: 'triceps',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['chest', 'front_delts'],
    equipment: { ar: 'جهاز الترايسبس ديبس', en: 'Tricep Dip Machine' },
    equipmentType: 'machine',
    visualSubtype: 'chest_press_machine',
    isCompound: true,
    defaultSets: 3,
    defaultReps: '10-12',
  },

  // ==================== FOREARMS (2) ====================
  {
    id: 'wrist_curl',
    name: { ar: 'سواعد داخلي بالدمبل', en: 'Seated Dumbbell Wrist Curls' },
    category: 'forearms',
    primaryMuscles: ['forearms'],
    secondaryMuscles: [],
    equipment: { ar: 'دمبل وبنش', en: 'Dumbbells & Bench' },
    equipmentType: 'dumbbell',
    visualSubtype: 'dumbbell',
    defaultSets: 3,
    defaultReps: '15-20',
  },
  {
    id: 'reverse_curl',
    name: { ar: 'بايسبس مقلوب للساعد', en: 'Reverse Barbell Curl' },
    category: 'forearms',
    primaryMuscles: ['forearms'],
    secondaryMuscles: ['biceps'],
    equipment: { ar: 'بار زجزاج / مستقيم', en: 'Barbell / EZ-Bar' },
    equipmentType: 'barbell',
    visualSubtype: 'barbell_free',
    defaultSets: 3,
    defaultReps: '12-15',
  },

  // ==================== CALVES (2) ====================
  {
    id: 'standing_calf_raise',
    name: { ar: 'سمانة واقف على الجهاز', en: 'Standing Calf Raises' },
    category: 'calves',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: { ar: 'جهاز السمانة الواقف', en: 'Standing Calf Machine' },
    equipmentType: 'machine',
    visualSubtype: 'calf_machine',
    anatomicalFocus: {
      region: 'calves',
      activeHeads: [{ en: 'Gastrocnemius', ar: 'الساقية (الجاستروك)' }],
      assistingHeads: [{ en: 'Soleus', ar: 'النعلية (السوليوس)' }],
    },
    defaultSets: 3,
    defaultReps: '15-20',
  },
  {
    id: 'seated_calf_raise',
    name: { ar: 'سمانة جالس على الجهاز', en: 'Seated Calf Raises' },
    category: 'calves',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: { ar: 'جهاز السمانة الجالس', en: 'Seated Calf Machine' },
    equipmentType: 'machine',
    visualSubtype: 'calf_machine',
    anatomicalFocus: {
      region: 'calves',
      activeHeads: [{ en: 'Soleus', ar: 'النعلية (السوليوس)' }],
      assistingHeads: [{ en: 'Gastrocnemius', ar: 'الساقية (الجاستروك)' }],
    },
    defaultSets: 3,
    defaultReps: '15-20',
  },

  // ==================== ABS / CORE (4) ====================
  {
    id: 'plank',
    name: { ar: 'بلانك ثابت للبطن والكور', en: 'Forearm Plank' },
    category: 'abs',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['obliques', 'lower_back'],
    equipment: { ar: 'وزن الجسم', en: 'Bodyweight' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    defaultSets: 3,
    defaultReps: '45-60s',
  },
  {
    id: 'cable_crunch',
    name: { ar: 'بطن بالكابل (كابل كرانش)', en: 'Kneeling Cable Crunch' },
    category: 'abs',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['obliques'],
    equipment: { ar: 'كابل عالي وحبل', en: 'High Cable & Rope' },
    equipmentType: 'cable',
    visualSubtype: 'cable_tower',
    defaultSets: 3,
    defaultReps: '15-20',
  },
  {
    id: 'hanging_leg_raise',
    name: { ar: 'رفع أرجل معلق للبطن السفلي', en: 'Hanging Leg Raises' },
    category: 'abs',
    primaryMuscles: ['abs', 'obliques'],
    secondaryMuscles: ['forearms'],
    equipment: { ar: 'بار العقلة (وزن الجسم)', en: 'Pull-Up Bar (Bodyweight)' },
    equipmentType: 'bodyweight',
    visualSubtype: 'bodyweight_rig',
    defaultSets: 3,
    defaultReps: '10-15',
  },
  {
    id: 'ab_crunch_machine',
    name: { ar: 'جهاز البطن (أب كرانش ماشين)', en: 'Seated Ab Crunch Machine' },
    category: 'abs',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['obliques'],
    equipment: { ar: 'جهاز البطن', en: 'Ab Crunch Machine' },
    equipmentType: 'machine',
    visualSubtype: 'ab_machine',
    defaultSets: 3,
    defaultReps: '15-20',
  },
];

export const EXERCISE_BY_ID: Record<string, ExerciseItem> = Object.fromEntries(
  EXERCISE_LIBRARY.map((ex) => [ex.id, ex])
);

export const CATEGORY_BY_ID: Record<ExerciseCategory, { ar: string; en: string }> =
  Object.fromEntries(EXERCISE_CATEGORIES.map((c) => [c.id, { ar: c.ar, en: c.en }])) as Record<
    ExerciseCategory,
    { ar: string; en: string }
  >;

export function resolveVisualSubtype(exercise?: ExerciseItem | null): MachineVisualSubtype {
  if (!exercise) return 'bodyweight_rig';
  if (exercise.visualSubtype) return exercise.visualSubtype;
  switch (exercise.equipmentType) {
    case 'barbell':
      return 'barbell_free';
    case 'dumbbell':
      return 'dumbbell';
    case 'cable':
      return 'cable_tower';
    case 'machine':
      return 'chest_press_machine';
    default:
      return 'bodyweight_rig';
  }
}

export function resolveAnatomicalFocus(exercise?: ExerciseItem | null): AnatomicalSegmentFocus | null {
  if (!exercise) return null;
  if (exercise.anatomicalFocus) return exercise.anatomicalFocus;

  const p = exercise.primaryMuscles;
  if (p.includes('quads')) {
    return {
      region: 'quads',
      activeHeads: [
        { en: 'Rectus femoris', ar: 'المستقيمة الفخذية' },
        { en: 'Vastus lateralis', ar: 'المتسعة الوحشية' },
        { en: 'Vastus medialis (VMO)', ar: 'المتسعة الإنسية (VMO)' },
      ],
    };
  }
  if (p.includes('front_delts') || p.includes('side_delts') || p.includes('rear_delts')) {
    const heads = [];
    if (p.includes('front_delts')) heads.push({ en: 'Anterior deltoid', ar: 'الدالية الأمامية' });
    if (p.includes('side_delts')) heads.push({ en: 'Lateral deltoid', ar: 'الدالية الجانبية' });
    if (p.includes('rear_delts')) heads.push({ en: 'Posterior deltoid', ar: 'الدالية الخلفية' });
    return { region: 'deltoids', activeHeads: heads };
  }
  if (p.includes('chest')) {
    return {
      region: 'chest',
      activeHeads: [
        { en: 'Sternocostal head', ar: 'القصّية الضلعية' },
        { en: 'Clavicular head', ar: 'الترقوية (أعلى الصدر)' },
      ],
    };
  }
  if (p.includes('lats') || p.includes('upper_back') || p.includes('lower_back') || p.includes('traps')) {
    return {
      region: 'back',
      activeHeads: [
        { en: 'Latissimus dorsi', ar: 'الظهر العريضة (اللاتس)' },
        { en: 'Rhomboids & Mid-Traps', ar: 'أعلى الظهر والترابيس' },
      ],
    };
  }
  if (p.includes('hamstrings') || p.includes('glutes')) {
    return {
      region: 'hamstrings_glutes',
      activeHeads: [
        { en: 'Biceps femoris', ar: 'ذات الرأسين الفخذية' },
        { en: 'Gluteus maximus', ar: 'الألوية الكبرى' },
      ],
    };
  }
  if (p.includes('biceps') || p.includes('triceps') || p.includes('forearms')) {
    return {
      region: 'arms',
      activeHeads: p.includes('triceps')
        ? [
            { en: 'Triceps long head', ar: 'الرأس الطويل للترايسبس' },
            { en: 'Triceps lateral head', ar: 'الرأس الجانبي للترايسبس' },
          ]
        : [
            { en: 'Biceps brachii (Long & Short)', ar: 'البايسبس (الطويل والقصير)' },
            { en: 'Brachialis', ar: 'العضدية (البراكياليس)' },
          ],
    };
  }
  if (p.includes('calves')) {
    return {
      region: 'calves',
      activeHeads: [
        { en: 'Gastrocnemius', ar: 'الساقية (الجاستروك)' },
        { en: 'Soleus', ar: 'النعلية (السوليوس)' },
      ],
    };
  }
  return {
    region: 'core',
    activeHeads: [
      { en: 'Rectus abdominis', ar: 'المستقيمة البطنية' },
      { en: 'External obliques', ar: 'المائلة الخارجية (الأجناب)' },
    ],
  };
}

function normalizeExerciseText(val: string): string {
  return val
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^a-z0-9\u0600-\u06ff\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Matches a saved `weekly_plan_trainings.exercise_name` back to its structured ExerciseItem
 * across English and Arabic names so equipment visuals and 3D muscle diagrams render automatically.
 */
export function findExerciseByName(name: string): ExerciseItem | undefined {
  const target = normalizeExerciseText(name);
  if (!target) return undefined;

  const exact = EXERCISE_LIBRARY.find(
    (ex) =>
      normalizeExerciseText(ex.name.en) === target ||
      normalizeExerciseText(ex.name.ar) === target ||
      ex.id === target
  );
  if (exact) return exact;

  return EXERCISE_LIBRARY.find((ex) => {
    const en = normalizeExerciseText(ex.name.en);
    const ar = normalizeExerciseText(ex.name.ar);
    return en.includes(target) || target.includes(en) || ar.includes(target) || target.includes(ar);
  });
}
