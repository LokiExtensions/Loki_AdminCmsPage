<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Eris;

use Eris\Generators;
use Eris\TestTrait;
use Loki\AdminCmsPage\Test\Unit\Controller\Adminhtml\Index\FormTest;

class FormPageIdentifierTest extends FormTest
{
    use TestTrait;

    public function testNonPositiveIdentifiersNeverReadAnExistingPage(): void
    {
        $this->forAll(Generators::choose(-2147483648, 0))->then(function (int $pageId): void {
            $this->assertNewPage($pageId);
        });
    }
}
