// SECA parameters are the actual CRUD input map, not the pushed context copy.
def changed = ['facilityGstin', 'gstStateCode', 'postalCode', 'countryGeoId'].findAll { parameters.containsKey(it) }
if (!changed) return
def existing = parameters.facilityId ? ec.entity.find('mantle.facility.Facility').condition('facilityId', parameters.facilityId).one() : null
changed.each { field ->
    def value = parameters[field]?.toString()?.trim() ?: ''
    parameters[field] = field == 'facilityGstin' ? value.toUpperCase(Locale.ROOT) : value
}
def value = { field -> parameters.containsKey(field) ? parameters[field] : existing?.get(field) }
def error = { field, message -> ec.message.addValidationError(null, field, null, message, null) }
def gstin = value('facilityGstin') ?: ''
def state = value('gstStateCode') ?: ''
if (changed.contains('gstStateCode') && state && !(state ==~ /[0-9]{2}/ && ec.entity.find('zenith.erp.india.IndiaState').condition('stateCode', state).one())) {
    error('gstStateCode', 'Enter a valid two-digit GST State Code (India).')
}
if (gstin && changed.any { it in ['facilityGstin', 'gstStateCode'] }) {
    def check = ec.service.sync().name('zenith.india.GstServices.validate#Gstin').parameters([gstin:gstin]).call()
    if (!check.isValid) error('facilityGstin', check.errorMessage)
    else if (state != check.stateCode) error('facilityGstin', 'Facility GSTIN must match the GST State Code (India).')
}
// International facilities retain their country's postal format. The inventory PIN field defaults to India.
def country = value('countryGeoId') ?: 'IND'
def pin = value('postalCode') ?: ''
if (changed.any { it in ['postalCode', 'countryGeoId'] } && country == 'IND' && pin && !(pin ==~ /[1-9][0-9]{5}/)) {
    error('postalCode', 'Pincode must contain exactly 6 digits and cannot start with 0.')
}
