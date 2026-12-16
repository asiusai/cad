import { blackPlastic } from '../src/materials.ts'
export const kind = 'assembly'
// Editable brepjs operations; solved native sketches are in profiles.ts.
import { init } from 'brepjs'
import { Design, assembly } from "../src/assembly.ts"
import { box, cylinder, cone, prism, copy, compound, union, cut, commonAll, round, bevel, mirror, matrix, loft, repair, finish, translated, addTool, subtractTool } from "../src/geometry.ts"
import * as sketch from './profiles.ts'
import { component as external_dragon } from "../dragon-q6a/model.ts"
import { component as external_cam_rev_a } from "../cam/rev-a/model.ts"
import { component as external_lens_mount } from "../lens-mount/model.ts"
import { component as external_lens_wide } from "../lens-wide-1.7mm-ir/model.ts"
import { component as external_usb_c_rev_b } from "../usb-c/pcb/rev-b/model.ts"

await init()

export const source = {"file": "hardware/freecad/v0-mirror-camera/v0-mirror-camera.FCStd", "sha256": "2d67dc0bb91ed8c8c108b2f9255ddda7732808a88f30185aa016ad6ab9326f2c"}
export const nativeParts = ["Assembly", "Carrier", "RearLensEnvelope", "CaseBase", "v0_usb_c_USBCSpacer", "Carrier001", "RearLensEnvelope001"]
const dimensions = {
  driverEDLAccessLength: -3.0,
  driverPowerUSBAccessLength: -8.0,
  driverContinuousCameraBlockLength: -21.8,
  driverCapCaseScrewHolesLength: -4.0,
  driverCoveredBootClearanceLength: 0.3,
  driverCapInterfacesLength: -4.0,
  driverOuterCapLength: 2.0,
  exposedInterfacesLength: -7.3,
  tallComponentUndersideReliefLength: 1.0,
  dragonUSBCutoutLength: -2.0,
  boardClearanceHolesLength: -2.0,
  plateThicknessLength: 2.0,
  rearBarrelLengthLength: 12.0,
  daughterboardPlugAccessLength: -8.0,
  caseBlindInsertPocketsLength: -3.6,
  caseInsertBossStockLength: 5.5,
  v0MountGuideFloorRoundRadius: 0.2,
  v0MountCenterGuideLength: 0.8,
  v0MountEntrySlotsLength: 2.04,
  v0MountFootChannelsLength: 2.08,
  v0MountBackingLength: 3.12,
  basePowerUSBAccessLength: -8.0,
  antennaSideExitLength: 4.0,
  caseBaseOuterCornerFilletsRadius: 1.0,
  recessedNutPocketsLength: 2.0,
  baseM3ClearanceLength: -5.5,
  boardSupportSeatsLength: 2.7,
  nutBossBackingLength: 0.8,
  caseBottomWallsLength: 8.2,
  caseBottomFloorLength: 2.0,
  usbCSpacerThicknessLength: -0.4,
  passengerEDLAccessLength: -3.0,
  passengerPowerUSBAccessLength: -8.0,
  passengerContinuousCameraBlockLength: -21.8,
  passengerCapCaseScrewHolesLength: -4.0,
  passengerCoveredBootClearanceLength: 0.3,
  passengerCapInterfacesLength: -4.0,
  passengerOuterCapLength: 2.0,
  exposedInterfaces001Length: -7.3,
  tallComponentUndersideRelief001Length: 1.0,
  dragonUSBCutout001Length: -2.0,
  boardClearanceHoles001Length: -2.0,
  plateThickness001Length: 2.0,
  rearBarrelLength001Length: 12.0,
}

function construct(p = dimensions, selectedPart?: string) {
  using design = new Design()
  const Assembly = design.feature("Assembly", () => assembly({"driver-camera-unit": CameraUnit(), "passenger-camera-unit": PassengerUnit()}))
  const CameraUnit = design.feature("CameraUnit", () => finish(assembly({"dragon-stripped-usb-c-power": Dragon(), "full-dragon-cover-and-camera-mount": Carrier(), "front-camera": FrontCamera(), "rear-camera": RearCamera(), "mirror-case-bottom": CaseBase(), "optional-usb-c-pcb": DriverUSBBoard(), "usb-c-spacer": DriverUSBSpacer()}), {"placement": {"position": [0.0, 45.0, 45.0], "quaternion": [0.0, 0.7071067811865475, 0.7071067811865476, 6.123233995736766e-17]}}))
  const Dragon = design.feature("Dragon", () => finish(copy(v0_dragon_q6a_G00015()), {"placement": {"position": [3.82005, -0.46565, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}}))
  const v0_dragon_q6a_G00015 = design.feature("v0_dragon_q6a_G00015", () => external_dragon("G00015"))
  const Carrier = design.feature("Carrier", () => finish(copy(DriverEDLAccess()), { color: blackPlastic }))
  const DriverEDLAccess = design.feature("DriverEDLAccess", () => finish(subtractTool(DriverPowerUSBAccess(), prism(sketch.DriverEDLAccess_profiles, [-0.0, -0.0, p.driverEDLAccessLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const DriverPowerUSBAccess = design.feature("DriverPowerUSBAccess", () => finish(subtractTool(RearCameraBlindInsertPockets(), prism(sketch.DriverPowerUSBAccess_profiles, [-0.0, -0.0, p.driverPowerUSBAccessLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const RearCameraBlindInsertPockets = design.feature("RearCameraBlindInsertPockets", () => finish(subtractTool(RearCameraHolderHeadRecesses(), prism(sketch.RearCameraBlindInsertPockets_profiles, [-3.38289343482927, -0.0, -1.2312725159724087])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const RearCameraHolderHeadRecesses = design.feature("RearCameraHolderHeadRecesses", () => finish(subtractTool(FrontCameraBlindInsertPockets(), prism(sketch.RearCameraHolderHeadRecesses_profiles, [-1.8793852415718166, -0.0, -0.6840402866513382])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const FrontCameraBlindInsertPockets = design.feature("FrontCameraBlindInsertPockets", () => finish(subtractTool(FrontCameraHolderHeadRecesses(), prism(sketch.FrontCameraBlindInsertPockets_profiles, [2.7577599952283194, -0.0, -2.314035394871544])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const FrontCameraHolderHeadRecesses = design.feature("FrontCameraHolderHeadRecesses", () => finish(subtractTool(RearCameraCameraLands(), prism(sketch.FrontCameraHolderHeadRecesses_profiles, [1.5320888862379551, -0.0, -1.28557521937308])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const RearCameraCameraLands = design.feature("RearCameraCameraLands", () => finish(addTool(FrontCameraCameraLands(), prism(sketch.RearCameraCameraLands_profiles, [1.4095389311788624, 0.0, 0.5130302149885037])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const FrontCameraCameraLands = design.feature("FrontCameraCameraLands", () => finish(addTool(DriverContinuousCameraBlock(), prism(sketch.FrontCameraCameraLands_profiles, [-1.1490666646784664, 0.0, 0.96418141452981])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const DriverContinuousCameraBlock = design.feature("DriverContinuousCameraBlock", () => finish(addTool(DriverCapCaseScrewHoles(), prism(sketch.DriverContinuousCameraBlock_profiles, [0.0, p.driverContinuousCameraBlockLength, 4.36e-15])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const DriverCapCaseScrewHoles = design.feature("DriverCapCaseScrewHoles", () => finish(subtractTool(DriverCoveredBootClearance(), prism(sketch.DriverCapCaseScrewHoles_profiles, [-0.0, -0.0, p.driverCapCaseScrewHolesLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const DriverCoveredBootClearance = design.feature("DriverCoveredBootClearance", () => finish(subtractTool(DriverCapInterfaces(), prism(sketch.DriverCoveredBootClearance_profiles, [-0.0, 3e-17, p.driverCoveredBootClearanceLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const DriverCapInterfaces = design.feature("DriverCapInterfaces", () => finish(subtractTool(DriverOuterCap(), prism(sketch.DriverCapInterfaces_profiles, [-0.0, -0.0, p.driverCapInterfacesLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const DriverOuterCap = design.feature("DriverOuterCap", () => finish(addTool(ExposedInterfaces(), prism(sketch.DriverOuterCap_profiles, [0.0, 0.0, p.driverOuterCapLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const ExposedInterfaces = design.feature("ExposedInterfaces", () => finish(subtractTool(TallComponentUndersideRelief(), prism(sketch.ExposedInterfaces_profiles, [-0.0, -0.0, p.exposedInterfacesLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const TallComponentUndersideRelief = design.feature("TallComponentUndersideRelief", () => finish(subtractTool(DragonUSBCutout(), prism(sketch.TallComponentUndersideRelief_profiles, [0.0, 0.0, p.tallComponentUndersideReliefLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const DragonUSBCutout = design.feature("DragonUSBCutout", () => finish(subtractTool(BoardClearanceHoles(), prism(sketch.DragonUSBCutout_profiles, [-0.0, -0.0, p.dragonUSBCutoutLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const BoardClearanceHoles = design.feature("BoardClearanceHoles", () => finish(subtractTool(PlateThickness(), prism(sketch.BoardClearanceHoles_profiles, [-0.0, -0.0, p.boardClearanceHolesLength])), {"refine": true, "color": [0.16862745098039217, 0.1803921568627451, 0.19607843137254902, 1.0]}))
  const PlateThickness = design.feature("PlateThickness", () => finish(prism(sketch.PlateThickness_profiles, [0.0, 0.0, p.plateThicknessLength]), {"refine": true, "color": [0.16862745098039217, 0.1803921568627451, 0.19607843137254902, 1.0]}))
  const FrontCamera = design.feature("FrontCamera", () => finish(assembly({"FrontPCB": FrontPCB(), "FrontHolder": FrontHolder(), "FrontLens": FrontLens()}), {"placement": {"position": [-20.0, 2.75, 18.646154730764625], "quaternion": [0.0, 0.4226182617406995, 0.0, -0.9063077870366499]}}))
  const FrontPCB = design.feature("FrontPCB", () => copy(CameraRevAPopulation()))
  const CameraRevAPopulation = design.feature("CameraRevAPopulation", () => external_cam_rev_a("CameraRevAPopulation"))
  const FrontHolder = design.feature("FrontHolder", () => copy(v0_CameraWideHolder()))
  const v0_CameraWideHolder = design.feature("v0_CameraWideHolder", () => external_lens_mount("CameraWideHolder"))
  const FrontLens = design.feature("FrontLens", () => finish(copy(components_G01842()), {"placement": {"position": [0.0, 0.0, 6.9208], "quaternion": [0.0, 0.0, 1.0, 6.123233995736766e-17]}}))
  const components_G01842 = design.feature("components_G01842", () => external_lens_wide("G01842"))
  const RearCamera = design.feature("RearCamera", () => finish(assembly({"RearPCB": RearPCB(), "RearHolder": RearHolder(), "3-6mm-lens-envelope-unverified": RearLensEnvelope()}), {"placement": {"position": [20.0, 2.75, 19.93506502312672], "quaternion": [0.0, 0.573576436351046, 0.0, 0.8191520442889918]}}))
  const RearPCB = design.feature("RearPCB", () => copy(CameraRevAPopulation()))
  const RearHolder = design.feature("RearHolder", () => copy(v0_CameraWideHolder()))
  const RearLensEnvelope = design.feature("RearLensEnvelope", () => copy(RearBarrelLength()))
  const RearBarrelLength = design.feature("RearBarrelLength", () => finish(prism(sketch.RearBarrelLength_profiles, [0.0, 0.0, p.rearBarrelLengthLength]), {"refine": true, "color": [0.11764705882352941, 0.11764705882352941, 0.12941176470588237, 1.0]}))
  const CaseBase = design.feature("CaseBase", () => finish(copy(DaughterboardPlugAccess()), { color: blackPlastic }))
  const DaughterboardPlugAccess = design.feature("DaughterboardPlugAccess", () => finish(subtractTool(CaseBlindInsertPockets(), prism(sketch.DaughterboardPlugAccess_profiles, [-0.0, -0.0, p.daughterboardPlugAccessLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const CaseBlindInsertPockets = design.feature("CaseBlindInsertPockets", () => finish(subtractTool(CaseInsertBossStock(), prism(sketch.CaseBlindInsertPockets_profiles, [-0.0, -0.0, p.caseBlindInsertPocketsLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const CaseInsertBossStock = design.feature("CaseInsertBossStock", () => finish(addTool(V0MountGuideFloorRound(), prism(sketch.CaseInsertBossStock_profiles, [0.0, 0.0, p.caseInsertBossStockLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const V0MountGuideFloorRound = design.feature("V0MountGuideFloorRound", () => finish(round(V0MountCenterGuide(), p.v0MountGuideFloorRoundRadius, sketch.V0MountGuideFloorRound_edges, sketch.V0MountGuideFloorRound_curves), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const V0MountCenterGuide = design.feature("V0MountCenterGuide", () => finish(subtractTool(V0MountEntrySlots(), prism(sketch.V0MountCenterGuide_profiles, [-8e-17, -1.6e-16, p.v0MountCenterGuideLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const V0MountEntrySlots = design.feature("V0MountEntrySlots", () => finish(subtractTool(V0MountFootChannels(), prism(sketch.V0MountEntrySlots_profiles, [-2.04e-16, -4.08e-16, p.v0MountEntrySlotsLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const V0MountFootChannels = design.feature("V0MountFootChannels", () => finish(subtractTool(V0MountBacking(), prism(sketch.V0MountFootChannels_profiles, [-2.08e-16, -4.16e-16, p.v0MountFootChannelsLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const V0MountBacking = design.feature("V0MountBacking", () => finish(addTool(BasePowerUSBAccess(), prism(sketch.V0MountBacking_profiles, [0.0, 0.0, p.v0MountBackingLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const BasePowerUSBAccess = design.feature("BasePowerUSBAccess", () => finish(subtractTool(AntennaSideExit(), prism(sketch.BasePowerUSBAccess_profiles, [-0.0, -0.0, p.basePowerUSBAccessLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const AntennaSideExit = design.feature("AntennaSideExit", () => finish(subtractTool(CaseBaseOuterCornerFillets(), prism(sketch.AntennaSideExit_profiles, [p.antennaSideExitLength, 0.0, 8e-16])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const CaseBaseOuterCornerFillets = design.feature("CaseBaseOuterCornerFillets", () => finish(round(RecessedNutPockets(), p.caseBaseOuterCornerFilletsRadius, sketch.CaseBaseOuterCornerFillets_edges, sketch.CaseBaseOuterCornerFillets_curves), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const RecessedNutPockets = design.feature("RecessedNutPockets", () => finish(subtractTool(BaseM3Clearance(), prism(sketch.RecessedNutPockets_profiles, [0.0, 0.0, p.recessedNutPocketsLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const BaseM3Clearance = design.feature("BaseM3Clearance", () => finish(subtractTool(BoardSupportSeats(), prism(sketch.BaseM3Clearance_profiles, [-0.0, -0.0, p.baseM3ClearanceLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const BoardSupportSeats = design.feature("BoardSupportSeats", () => finish(addTool(NutBossBacking(), prism(sketch.BoardSupportSeats_profiles, [0.0, 0.0, p.boardSupportSeatsLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const NutBossBacking = design.feature("NutBossBacking", () => finish(addTool(CaseBottomWalls(), prism(sketch.NutBossBacking_profiles, [0.0, 0.0, p.nutBossBackingLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const CaseBottomWalls = design.feature("CaseBottomWalls", () => finish(addTool(CaseBottomFloor(), prism(sketch.CaseBottomWalls_profiles, [0.0, 0.0, p.caseBottomWallsLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const CaseBottomFloor = design.feature("CaseBottomFloor", () => finish(prism(sketch.CaseBottomFloor_profiles, [0.0, 0.0, p.caseBottomFloorLength]), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const DriverUSBBoard = design.feature("DriverUSBBoard", () => finish(copy(v0_usb_c_PCB()), {"placement": {"position": [35.120050000000006, -4.465650000000144, 1.5999999999999994], "quaternion": [0.0, 0.0, 0.7071067811865475, 0.7071067811865476]}}))
  const v0_usb_c_PCB = design.feature("v0_usb_c_PCB", () => external_usb_c_rev_b("board"))
  const DriverUSBSpacer = design.feature("DriverUSBSpacer", () => finish(copy(v0_usb_c_USBCSpacer()), {"placement": {"position": [35.120050000000006, -4.465650000000144, 1.5999999999999994], "quaternion": [0.0, 0.0, 0.7071067811865475, 0.7071067811865476]}}))
  const v0_usb_c_USBCSpacer = design.feature("v0_usb_c_USBCSpacer", () => copy(v0_usb_c_SpacerThickness()))
  const v0_usb_c_SpacerThickness = design.feature("v0_usb_c_SpacerThickness", () => finish(prism(sketch.v0_usb_c_SpacerThickness_profiles, [-0.0, -0.0, p.usbCSpacerThicknessLength]), {"refine": true, "color": blackPlastic}))
  const PassengerUnit = design.feature("PassengerUnit", () => finish(assembly({"passenger-dragon": Dragon001(), "passenger-case-bottom": PassengerCaseBase(), "passenger-camera-mount": Carrier001(), "passenger-front-camera": PassengerFrontCamera(), "passenger-rear-camera": PassengerRearCamera(), "optional-usb-c-pcb001": PassengerUSBBoard(), "usb-c-spacer001": PassengerUSBSpacer()}), {"placement": {"position": [0.0, -45.0, 45.0], "quaternion": [0.7071067811865475, 0.0, 0.0, 0.7071067811865476]}}))
  const Dragon001 = design.feature("Dragon001", () => finish(copy(v0_dragon_q6a_G00015()), {"placement": {"position": [3.82005, -0.46565, 0.0], "quaternion": [0.0, 0.0, 0.0, 1.0]}}))
  const PassengerCaseBase = design.feature("PassengerCaseBase", () => copy(CaseBase()))
  const Carrier001 = design.feature("Carrier001", () => finish(copy(PassengerEDLAccess()), { color: blackPlastic }))
  const PassengerEDLAccess = design.feature("PassengerEDLAccess", () => finish(subtractTool(PassengerPowerUSBAccess(), prism(sketch.PassengerEDLAccess_profiles, [-0.0, -0.0, p.passengerEDLAccessLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const PassengerPowerUSBAccess = design.feature("PassengerPowerUSBAccess", () => finish(subtractTool(PassengerRearCameraBlindInsertPockets(), prism(sketch.PassengerPowerUSBAccess_profiles, [-0.0, -0.0, p.passengerPowerUSBAccessLength])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const PassengerRearCameraBlindInsertPockets = design.feature("PassengerRearCameraBlindInsertPockets", () => finish(subtractTool(PassengerRearCameraHolderHeadRecesses(), prism(sketch.PassengerRearCameraBlindInsertPockets_profiles, [3.3828934348292714, -0.0, -1.2312725159724047])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerRearCameraHolderHeadRecesses = design.feature("PassengerRearCameraHolderHeadRecesses", () => finish(subtractTool(PassengerFrontCameraBlindInsertPockets(), prism(sketch.PassengerRearCameraHolderHeadRecesses_profiles, [1.8793852415718173, -0.0, -0.684040286651336])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerFrontCameraBlindInsertPockets = design.feature("PassengerFrontCameraBlindInsertPockets", () => finish(subtractTool(PassengerFrontCameraHolderHeadRecesses(), prism(sketch.PassengerFrontCameraBlindInsertPockets_profiles, [-2.757759995228319, -0.0, -2.3140353948715444])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerFrontCameraHolderHeadRecesses = design.feature("PassengerFrontCameraHolderHeadRecesses", () => finish(subtractTool(PassengerRearCameraCameraLands(), prism(sketch.PassengerFrontCameraHolderHeadRecesses_profiles, [-1.532088886237955, -0.0, -1.2855752193730803])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerRearCameraCameraLands = design.feature("PassengerRearCameraCameraLands", () => finish(addTool(PassengerFrontCameraCameraLands(), prism(sketch.PassengerRearCameraCameraLands_profiles, [-1.4095389311788629, 0.0, 0.513030214988502])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerFrontCameraCameraLands = design.feature("PassengerFrontCameraCameraLands", () => finish(addTool(PassengerContinuousCameraBlock(), prism(sketch.PassengerFrontCameraCameraLands_profiles, [1.1490666646784662, 0.0, 0.9641814145298102])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerContinuousCameraBlock = design.feature("PassengerContinuousCameraBlock", () => finish(addTool(PassengerCapCaseScrewHoles(), prism(sketch.PassengerContinuousCameraBlock_profiles, [0.0, p.passengerContinuousCameraBlockLength, 4.36e-15])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerCapCaseScrewHoles = design.feature("PassengerCapCaseScrewHoles", () => finish(subtractTool(PassengerCoveredBootClearance(), prism(sketch.PassengerCapCaseScrewHoles_profiles, [-0.0, -0.0, p.passengerCapCaseScrewHolesLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerCoveredBootClearance = design.feature("PassengerCoveredBootClearance", () => finish(subtractTool(PassengerCapInterfaces(), prism(sketch.PassengerCoveredBootClearance_profiles, [-0.0, 3e-17, p.passengerCoveredBootClearanceLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerCapInterfaces = design.feature("PassengerCapInterfaces", () => finish(subtractTool(PassengerOuterCap(), prism(sketch.PassengerCapInterfaces_profiles, [-0.0, -0.0, p.passengerCapInterfacesLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const PassengerOuterCap = design.feature("PassengerOuterCap", () => finish(addTool(ExposedInterfaces001(), prism(sketch.PassengerOuterCap_profiles, [0.0, 0.0, p.passengerOuterCapLength])), {"refine": true, "color": [0.6, 0.6, 0.6, 1]}))
  const ExposedInterfaces001 = design.feature("ExposedInterfaces001", () => finish(subtractTool(TallComponentUndersideRelief001(), prism(sketch.ExposedInterfaces001_profiles, [-0.0, -0.0, p.exposedInterfaces001Length])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const TallComponentUndersideRelief001 = design.feature("TallComponentUndersideRelief001", () => finish(subtractTool(DragonUSBCutout001(), prism(sketch.TallComponentUndersideRelief001_profiles, [0.0, 0.0, p.tallComponentUndersideRelief001Length])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const DragonUSBCutout001 = design.feature("DragonUSBCutout001", () => finish(subtractTool(BoardClearanceHoles001(), prism(sketch.DragonUSBCutout001_profiles, [-0.0, -0.0, p.dragonUSBCutout001Length])), {"refine": true, "color": [0.6470588235294118, 0.6784313725490196, 0.7176470588235294, 1.0]}))
  const BoardClearanceHoles001 = design.feature("BoardClearanceHoles001", () => finish(subtractTool(PlateThickness001(), prism(sketch.BoardClearanceHoles001_profiles, [-0.0, -0.0, p.boardClearanceHoles001Length])), {"refine": true, "color": [0.16862745098039217, 0.1803921568627451, 0.19607843137254902, 1.0]}))
  const PlateThickness001 = design.feature("PlateThickness001", () => finish(prism(sketch.PlateThickness001_profiles, [0.0, 0.0, p.plateThickness001Length]), {"refine": true, "color": [0.16862745098039217, 0.1803921568627451, 0.19607843137254902, 1.0]}))
  const PassengerFrontCamera = design.feature("PassengerFrontCamera", () => finish(assembly({"passenger-FrontPCB": FrontPCB001(), "passenger-FrontHolder": FrontHolder001(), "passenger-FrontLens": FrontLens001()}), {"placement": {"position": [20.0, 2.75, 18.646154730764625], "quaternion": [0.0, 0.42261826174069944, 0.0, 0.9063077870366499]}}))
  const FrontPCB001 = design.feature("FrontPCB001", () => copy(CameraRevAPopulation()))
  const FrontHolder001 = design.feature("FrontHolder001", () => copy(v0_CameraWideHolder()))
  const FrontLens001 = design.feature("FrontLens001", () => finish(copy(components_G01842()), {"placement": {"position": [0.0, 0.0, 6.9208], "quaternion": [0.0, 0.0, 1.0, 6.123233995736766e-17]}}))
  const PassengerRearCamera = design.feature("PassengerRearCamera", () => finish(assembly({"passenger-RearPCB": RearPCB001(), "passenger-RearHolder": RearHolder001(), "passenger-3-6mm-lens-envelope-unverified": RearLensEnvelope001()}), {"placement": {"position": [-20.0, 2.75, 19.93506502312672], "quaternion": [0.0, 0.5735764363510464, 0.0, -0.8191520442889916]}}))
  const RearPCB001 = design.feature("RearPCB001", () => copy(CameraRevAPopulation()))
  const RearHolder001 = design.feature("RearHolder001", () => copy(v0_CameraWideHolder()))
  const RearLensEnvelope001 = design.feature("RearLensEnvelope001", () => copy(RearBarrelLength001()))
  const RearBarrelLength001 = design.feature("RearBarrelLength001", () => finish(prism(sketch.RearBarrelLength001_profiles, [0.0, 0.0, p.rearBarrelLength001Length]), {"refine": true, "color": [0.11764705882352941, 0.11764705882352941, 0.12941176470588237, 1.0]}))
  const PassengerUSBBoard = design.feature("PassengerUSBBoard", () => finish(copy(v0_usb_c_PCB()), {"placement": {"position": [35.140100000000004, -4.531300000000144, 1.5999999999999994], "quaternion": [0.0, 0.0, 0.7071067811865475, 0.7071067811865476]}}))
  const PassengerUSBSpacer = design.feature("PassengerUSBSpacer", () => finish(copy(v0_usb_c_USBCSpacer()), {"placement": {"position": [35.140100000000004, -4.531300000000144, 1.5999999999999994], "quaternion": [0.0, 0.0, 0.7071067811865475, 0.7071067811865476]}}))
  const selected: Record<string, () => any> = {Assembly, Carrier, RearLensEnvelope, CaseBase, v0_usb_c_USBCSpacer, Carrier001, RearLensEnvelope001}
  if (selectedPart) {
    if (!selected[selectedPart]) throw Error("Unknown part: " + selectedPart)
    return assembly({ [selectedPart]: selected[selectedPart]!() })
  }
  return assembly({"v0-mirror-camera": Assembly()})
}

export default function build() { return construct(dimensions) }
export function part(name: string) { return construct(dimensions, name) }
