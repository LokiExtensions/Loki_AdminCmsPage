<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Integration\Controller\Adminhtml\Index;

use Loki\AdminComponents\UiComponent\FormDefinitionProvider;
use Magento\Framework\Stdlib\DateTime\TimezoneInterface;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\TestCase\AbstractBackendController;

#[AppArea('adminhtml')]
class DesignDateTest extends AbstractBackendController
{
    public function testScheduledDesignFieldsCarryTheFormatOfTheCoreDateFilter(): void
    {
        $definition = $this->_objectManager->get(FormDefinitionProvider::class)->get('cms_page_form', 'cms/page');
        $format = $this->_objectManager->get(TimezoneInterface::class)->getDateFormat();
        $fields = $definition->getFields();

        $this->assertSame($format, $fields['custom_theme_from']['date_format']);
        $this->assertSame($format, $fields['custom_theme_to']['date_format']);
    }
}
